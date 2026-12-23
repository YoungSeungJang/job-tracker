import { LoginIdentity } from './login-identity.entity.js'
import { ExpectedQuestion, InterviewQuestion, InterviewRound, Posting, Requirement, Stage } from './posting.entities.js'
import { Session } from './session.entity.js'
import { User } from './user.entity.js'

export const ENTITIES = [User, LoginIdentity, Session, Posting, Stage, Requirement, ExpectedQuestion, InterviewRound, InterviewQuestion]

export { ExpectedQuestion, InterviewQuestion, InterviewRound, LoginIdentity, Posting, Requirement, Session, Stage, User }
