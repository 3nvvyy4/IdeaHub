import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import request from 'supertest'
import { hash } from '@node-rs/argon2'

// Vitest config points the worker's DATABASE_URL at DATABASE_URL_TEST before
// these modules are imported. Assert it here so an accidental dev-DB run fails
// immediately instead of touching development data.
if (!process.env.DATABASE_URL_TEST || process.env.DATABASE_URL !== process.env.DATABASE_URL_TEST) {
  throw new Error('Tests must run against DATABASE_URL_TEST. Use `npm test`.')
}

const { app } = await import('../src/app.js')
const { prisma } = await import('../src/db/prisma.js')
const { pgPool } = await import('../src/db/session.js')

const MEMBER_PASSWORD = 'Password123!'
const ADMIN_PASSWORD = 'AdminPass123!'
const ADMIN_EMAIL = 'admin@example.com'

let adminPasswordHash

async function signup(username, email, password = MEMBER_PASSWORD) {
  return request(app).post('/api/auth/signup').send({ username, email, password })
}

async function loginAgent(identifier, password = MEMBER_PASSWORD) {
  const agent = request.agent(app)
  const response = await agent.post('/api/auth/login').send({ identifier, password })
  expect(response.status, JSON.stringify(response.body)).toBe(200)
  return { agent, user: response.body.data }
}

async function createMemberAgent(username, email) {
  const created = await signup(username, email)
  expect(created.status, JSON.stringify(created.body)).toBe(201)
  return loginAgent(username)
}

async function createAdminAgent() {
  return loginAgent('admin', ADMIN_PASSWORD)
}

async function createIdea(agent, overrides = {}) {
  const response = await agent.post('/api/ideas').send({
    title: overrides.title ?? 'Community Coding Night',
    description: overrides.description ?? 'A weekly evening for members to build projects together.',
    category: overrides.category ?? 'Project',
  })
  expect(response.status, JSON.stringify(response.body)).toBe(201)
  return response.body.data
}

async function approveIdea(adminAgent, ideaId) {
  const response = await adminAgent.post(`/api/admin/ideas/${ideaId}/approve`)
  expect(response.status, JSON.stringify(response.body)).toBe(200)
  return response.body.data
}

async function createApprovedIdea(memberAgent, adminAgent, overrides = {}) {
  const idea = await createIdea(memberAgent, overrides)
  return approveIdea(adminAgent, idea.id)
}

beforeAll(async () => {
  adminPasswordHash = await hash(ADMIN_PASSWORD)
})

beforeEach(async () => {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE comments, votes, ideas, users RESTART IDENTITY CASCADE',
  )
  await prisma.user.create({
    data: {
      username: 'admin',
      email: ADMIN_EMAIL,
      passwordHash: adminPasswordHash,
      fullName: 'IdeaHub Admin',
      role: 'admin',
    },
  })
})

afterAll(async () => {
  await prisma.$disconnect()
  await pgPool.end()
})

describe('IdeaHub API acceptance tests', () => {
  it('covers every section 17 acceptance scenario end to end', async () => {
    // Visitor signs up and logs in; member features become available.
    const signupResponse = await request(app).post('/api/auth/signup').send({
      username: 'NewMember',
      email: 'NewMember@Example.com',
      password: MEMBER_PASSWORD,
    })
    expect(signupResponse.status, JSON.stringify(signupResponse.body)).toBe(201)
    expect(signupResponse.body.data).toMatchObject({
      username: 'newmember',
      email: 'newmember@example.com',
      role: 'member',
    })
    expect(signupResponse.body.data).not.toHaveProperty('passwordHash')

    const { agent: memberAgent, user: member } = await loginAgent('newmember')
    const me = await memberAgent.get('/api/auth/me')
    expect(me.status, JSON.stringify(me.body)).toBe(200)
    expect(me.body.data.id).toBe(member.id)
    expect(me.body.data.role).toBe('member')

    // Member submits an idea; My Ideas shows it as pending.
    const pendingIdea = await createIdea(memberAgent, {
      title: 'Rooftop Solar Charging',
      description: 'Install solar charging benches around campus.',
      category: 'Improvement',
    })
    expect(pendingIdea.status).toBe('pending')
    const myIdeas = await memberAgent.get('/api/me/ideas')
    expect(myIdeas.status, JSON.stringify(myIdeas.body)).toBe(200)
    expect(myIdeas.body.data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: pendingIdea.id, status: 'pending' }),
      ]),
    )

    // Visitor searches for the pending idea and it is not visible.
    const visitor = request(app)
    const visitorSearch = await visitor.get('/api/ideas?search=Rooftop Solar Charging')
    expect(visitorSearch.status, JSON.stringify(visitorSearch.body)).toBe(200)
    expect(visitorSearch.body.data).toEqual([])
    expect(visitorSearch.body.meta.total).toBe(0)
    const visitorPendingDetail = await visitor.get(`/api/ideas/${pendingIdea.id}`)
    expect(visitorPendingDetail.status).toBe(404)
    expect(visitorPendingDetail.body.error.code).toBe('IDEA_NOT_FOUND')

    // Admin approves the idea; it appears on the public feed.
    const admin = await createAdminAgent()
    const approvedIdea = await approveIdea(admin.agent, pendingIdea.id)
    expect(approvedIdea.status).toBe('approved')
    expect(approvedIdea.publishedAt).toBeTruthy()

    const feedAfterApproval = await visitor.get('/api/ideas?limit=100')
    expect(feedAfterApproval.status, JSON.stringify(feedAfterApproval.body)).toBe(200)
    expect(feedAfterApproval.body.data.map((idea) => idea.id)).toContain(approvedIdea.id)

    // Admin rejects an idea with a reason; the author can read the rejection reason.
    const ideaToReject = await createIdea(memberAgent, {
      title: 'Unfunded Vending Machines',
      description: 'Replace the water fountains with snack machines.',
      category: 'Other',
    })
    const rejectResponse = await admin.agent
      .post(`/api/admin/ideas/${ideaToReject.id}/reject`)
      .send({ reason: 'Please keep proposals aligned with student wellbeing.' })
    expect(rejectResponse.status, JSON.stringify(rejectResponse.body)).toBe(200)
    expect(rejectResponse.body.data.status).toBe('rejected')
    const authorAfterReject = await memberAgent.get('/api/me/ideas')
    const rejectedForAuthor = authorAfterReject.body.data.find((idea) => idea.id === ideaToReject.id)
    expect(rejectedForAuthor).toMatchObject({
      status: 'rejected',
      rejectionReason: 'Please keep proposals aligned with student wellbeing.',
    })

    // Admin pins an approved idea; it appears at the top of the public feed.
    const pinResponse = await admin.agent.post(`/api/admin/ideas/${approvedIdea.id}/pin`)
    expect(pinResponse.status, JSON.stringify(pinResponse.body)).toBe(200)
    expect(pinResponse.body.data.isFeatured).toBe(true)
    const feedAfterPin = await visitor.get('/api/ideas?sort=recent&limit=100')
    expect(feedAfterPin.body.data[0].id).toBe(approvedIdea.id)

    // Member attempts duplicate voting; at most one vote exists per user per idea.
    const firstVote = await memberAgent.put(`/api/ideas/${approvedIdea.id}/vote`)
    expect(firstVote.status, JSON.stringify(firstVote.body)).toBe(200)
    expect(firstVote.body.data.voteCount).toBe(1)
    const duplicateVote = await memberAgent.put(`/api/ideas/${approvedIdea.id}/vote`)
    expect(duplicateVote.status, JSON.stringify(duplicateVote.body)).toBe(200)
    expect(duplicateVote.body.data.voteCount).toBe(1)
    expect(
      await prisma.vote.count({ where: { ideaId: approvedIdea.id, userId: member.id } }),
    ).toBe(1)

    // Member posts a comment; it appears on the published idea.
    const commentResponse = await memberAgent
      .post(`/api/ideas/${approvedIdea.id}/comments`)
      .send({ content: 'This would be useful all year round.' })
    expect(commentResponse.status, JSON.stringify(commentResponse.body)).toBe(201)
    const publicComments = await visitor.get(`/api/ideas/${approvedIdea.id}/comments`)
    expect(publicComments.status, JSON.stringify(publicComments.body)).toBe(200)
    expect(publicComments.body.data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: commentResponse.body.data.id,
          content: 'This would be useful all year round.',
        }),
      ]),
    )
    const detailAfterComment = await visitor.get(`/api/ideas/${approvedIdea.id}`)
    expect(detailAfterComment.body.data.commentCount).toBe(1)

    // Member attempts an admin action; access is denied.
    const forbiddenPin = await memberAgent.post(`/api/admin/ideas/${ideaToReject.id}/pin`)
    expect(forbiddenPin.status).toBe(403)
    expect(forbiddenPin.body.error.code).toBe('FORBIDDEN')
    const forbiddenApprove = await memberAgent.post(`/api/admin/ideas/${ideaToReject.id}/approve`)
    expect(forbiddenApprove.status).toBe(403)

    // Admin archives the idea; it disappears from the public feed.
    const archiveResponse = await admin.agent.post(`/api/admin/ideas/${approvedIdea.id}/archive`)
    expect(archiveResponse.status, JSON.stringify(archiveResponse.body)).toBe(200)
    expect(archiveResponse.body.data.status).toBe('archived')
    const feedAfterArchive = await visitor.get('/api/ideas?limit=100')
    expect(feedAfterArchive.body.data.map((idea) => idea.id)).not.toContain(approvedIdea.id)
    const searchAfterArchive = await visitor.get('/api/ideas?search=Rooftop Solar Charging')
    expect(searchAfterArchive.body.data).toEqual([])
    expect((await visitor.get(`/api/ideas/${approvedIdea.id}`)).status).toBe(404)
  })

  it('requires a reason when rejecting an idea (BR12)', async () => {
    const member = await createMemberAgent('ahmed', 'ahmed@example.com')
    const admin = await createAdminAgent()
    const idea = await createIdea(member.agent)

    for (const body of [{}, { reason: '   ' }]) {
      const invalid = await admin.agent.post(`/api/admin/ideas/${idea.id}/reject`).send(body)
      expect(invalid.status, JSON.stringify(invalid.body)).toBe(422)
      expect(invalid.body.error.code).toBe('VALIDATION_ERROR')
      expect(invalid.body.error.details.some((detail) => detail.field === 'reason')).toBe(true)
    }

    const rejected = await admin.agent
      .post(`/api/admin/ideas/${idea.id}/reject`)
      .send({ reason: '  Add a budget estimate.  ' })
    expect(rejected.status, JSON.stringify(rejected.body)).toBe(200)
    expect(rejected.body.data).toMatchObject({
      status: 'rejected',
      rejectionReason: 'Add a budget estimate.',
    })

    const authorIdeas = await member.agent.get('/api/me/ideas')
    expect(authorIdeas.body.data.find((item) => item.id === idea.id).rejectionReason).toBe(
      'Add a budget estimate.',
    )
  })

  it('returns an edited approved idea to pending while preserving votes and comments (BR14)', async () => {
    const member = await createMemberAgent('ahmed', 'ahmed@example.com')
    const admin = await createAdminAgent()
    const idea = await createApprovedIdea(member.agent, admin.agent)

    expect((await member.agent.put(`/api/ideas/${idea.id}/vote`)).status).toBe(200)
    expect(
      (
        await member.agent
          .post(`/api/ideas/${idea.id}/comments`)
          .send({ content: 'Existing discussion' })
      ).status,
    ).toBe(201)
    expect((await admin.agent.post(`/api/admin/ideas/${idea.id}/pin`)).status).toBe(200)

    const edited = await member.agent
      .patch(`/api/ideas/${idea.id}`)
      .send({ title: 'Community Coding Night v2' })
    expect(edited.status, JSON.stringify(edited.body)).toBe(200)
    expect(edited.body.data).toMatchObject({
      title: 'Community Coding Night v2',
      status: 'pending',
      isFeatured: false,
      publishedAt: null,
      reviewedBy: null,
      reviewedAt: null,
      rejectionReason: null,
      voteCount: 1,
      commentCount: 1,
    })

    const feed = await request(app).get('/api/ideas?limit=100')
    expect(feed.body.data.map((item) => item.id)).not.toContain(idea.id)
    const myIdeas = await member.agent.get('/api/me/ideas')
    expect(myIdeas.body.data.find((item) => item.id === idea.id).status).toBe('pending')

    const reapproved = await approveIdea(admin.agent, idea.id)
    expect(reapproved.status).toBe('approved')
    expect(reapproved.isFeatured).toBe(false)
    expect(reapproved.voteCount).toBe(1)
    expect(reapproved.commentCount).toBe(1)
  })

  it('rejects votes and comments on archived ideas (BR15)', async () => {
    const member = await createMemberAgent('ahmed', 'ahmed@example.com')
    const otherMember = await createMemberAgent('sara', 'sara@example.com')
    const admin = await createAdminAgent()
    const idea = await createApprovedIdea(member.agent, admin.agent)

    const archived = await admin.agent.post(`/api/admin/ideas/${idea.id}/archive`)
    expect(archived.status, JSON.stringify(archived.body)).toBe(200)
    expect(archived.body.data.status).toBe('archived')

    for (const agent of [member.agent, admin.agent]) {
      const vote = await agent.put(`/api/ideas/${idea.id}/vote`)
      expect(vote.status, JSON.stringify(vote.body)).toBe(409)
      expect(vote.body.error.code).toBe('IDEA_NOT_APPROVED')

      const unvote = await agent.delete(`/api/ideas/${idea.id}/vote`)
      expect(unvote.status, JSON.stringify(unvote.body)).toBe(409)
      expect(unvote.body.error.code).toBe('IDEA_NOT_APPROVED')

      const comment = await agent
        .post(`/api/ideas/${idea.id}/comments`)
        .send({ content: 'Archived ideas cannot receive comments' })
      expect(comment.status, JSON.stringify(comment.body)).toBe(409)
      expect(comment.body.error.code).toBe('IDEA_NOT_APPROVED')
    }

    const hiddenVote = await otherMember.agent.put(`/api/ideas/${idea.id}/vote`)
    expect(hiddenVote.status).toBe(404)
    expect(hiddenVote.body.error.code).toBe('IDEA_NOT_FOUND')

    const hiddenComment = await otherMember.agent
      .post(`/api/ideas/${idea.id}/comments`)
      .send({ content: 'Should be hidden' })
    expect(hiddenComment.status).toBe(404)
    expect(hiddenComment.body.error.code).toBe('IDEA_NOT_FOUND')

    const hiddenComments = await otherMember.agent.get(`/api/ideas/${idea.id}/comments`)
    expect(hiddenComments.status).toBe(404)
    const hiddenDetail = await otherMember.agent.get(`/api/ideas/${idea.id}`)
    expect(hiddenDetail.status).toBe(404)
  })

  it('allows pinning only approved ideas (BR10)', async () => {
    const member = await createMemberAgent('ahmed', 'ahmed@example.com')
    const admin = await createAdminAgent()
    const pending = await createIdea(member.agent)

    const pinPending = await admin.agent.post(`/api/admin/ideas/${pending.id}/pin`)
    expect(pinPending.status).toBe(409)
    expect(pinPending.body.error.code).toBe('IDEA_NOT_APPROVED')

    await approveIdea(admin.agent, pending.id)
    const pinned = await admin.agent.post(`/api/admin/ideas/${pending.id}/pin`)
    expect(pinned.status, JSON.stringify(pinned.body)).toBe(200)
    expect(pinned.body.data.isFeatured).toBe(true)

    const rejectCandidate = await createIdea(member.agent, { title: 'Rejected Candidate' })
    await admin.agent
      .post(`/api/admin/ideas/${rejectCandidate.id}/reject`)
      .send({ reason: 'Not feasible' })
    const pinRejected = await admin.agent.post(`/api/admin/ideas/${rejectCandidate.id}/pin`)
    expect(pinRejected.status).toBe(409)
    expect(pinRejected.body.error.code).toBe('IDEA_NOT_APPROVED')

    await admin.agent.post(`/api/admin/ideas/${pending.id}/archive`)
    const pinArchived = await admin.agent.post(`/api/admin/ideas/${pending.id}/pin`)
    expect(pinArchived.status).toBe(409)
    expect(pinArchived.body.error.code).toBe('IDEA_NOT_APPROVED')
  })

  it('enforces unique email and username (BR01)', async () => {
    const first = await signup('ahmed', 'ahmed@example.com')
    expect(first.status).toBe(201)

    const duplicateEmail = await request(app).post('/api/auth/signup').send({
      username: 'differentuser',
      email: 'AHMED@example.com',
      password: MEMBER_PASSWORD,
    })
    expect(duplicateEmail.status).toBe(409)
    expect(duplicateEmail.body.error.code).toBe('EMAIL_IN_USE')

    const duplicateUsername = await request(app).post('/api/auth/signup').send({
      username: 'Ahmed',
      email: 'different@example.com',
      password: MEMBER_PASSWORD,
    })
    expect(duplicateUsername.status).toBe(409)
    expect(duplicateUsername.body.error.code).toBe('USERNAME_TAKEN')
  })

  it('denies unauthenticated voting with 401', async () => {
    const member = await createMemberAgent('ahmed', 'ahmed@example.com')
    const admin = await createAdminAgent()
    const idea = await createApprovedIdea(member.agent, admin.agent)

    const vote = await request(app).put(`/api/ideas/${idea.id}/vote`)
    expect(vote.status).toBe(401)
    expect(vote.body.error.code).toBe('UNAUTHENTICATED')

    const unvote = await request(app).delete(`/api/ideas/${idea.id}/vote`)
    expect(unvote.status).toBe(401)
    expect(unvote.body.error.code).toBe('UNAUTHENTICATED')
  })

  it('leaves exactly one vote under concurrent duplicate requests', async () => {
    const member = await createMemberAgent('ahmed', 'ahmed@example.com')
    const admin = await createAdminAgent()
    const idea = await createApprovedIdea(member.agent, admin.agent)

    const responses = await Promise.all(
      Array.from({ length: 5 }, () => member.agent.put(`/api/ideas/${idea.id}/vote`)),
    )
    for (const response of responses) {
      expect(response.status, JSON.stringify(response.body)).toBe(200)
      expect(response.body.data.hasVoted).toBe(true)
    }

    expect(await prisma.vote.count({ where: { ideaId: idea.id, userId: member.user.id } })).toBe(1)
    const detail = await member.agent.get(`/api/ideas/${idea.id}`)
    expect(detail.body.data.voteCount).toBe(1)
    expect(detail.body.data.hasVoted).toBe(true)
  })
})
