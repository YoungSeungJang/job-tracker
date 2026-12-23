import type { MigrationInterface, QueryRunner } from 'typeorm'

/**
 * 첫 스키마: 사용자·외부 로그인 신원·세션, 공고와 하위 기록.
 * 하위 기록의 외래 키는 ON DELETE CASCADE라서 공고 삭제 한 문장으로 연결 기록까지 지워진다.
 */
export class InitialSchema1766361600000 implements MigrationInterface {
  name = 'InitialSchema1766361600000'

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE users (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        created_at timestamptz NOT NULL DEFAULT now()
      )`)
    await queryRunner.query(`
      CREATE TABLE login_identities (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        provider varchar(16) NOT NULL CHECK (provider IN ('google', 'kakao', 'dev')),
        subject varchar(255) NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT uq_login_identities_provider_subject UNIQUE (provider, subject)
      )`)
    await queryRunner.query(`CREATE INDEX ix_login_identities_user ON login_identities (user_id)`)
    await queryRunner.query(`
      CREATE TABLE sessions (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        token_hash varchar(64) NOT NULL,
        provider varchar(16) NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        expires_at timestamptz NOT NULL
      )`)
    await queryRunner.query(`CREATE UNIQUE INDEX uq_sessions_token_hash ON sessions (token_hash)`)
    await queryRunner.query(`CREATE INDEX ix_sessions_user ON sessions (user_id)`)
    await queryRunner.query(`CREATE INDEX ix_sessions_expires_at ON sessions (expires_at)`)

    await queryRunner.query(`
      CREATE TABLE postings (
        id varchar(64) PRIMARY KEY,
        user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        company varchar(100) NOT NULL,
        role varchar(100) NOT NULL,
        url varchar(2000) NOT NULL DEFAULT '',
        deadline date,
        status varchar(16) NOT NULL,
        is_sample boolean NOT NULL DEFAULT false,
        sort_order integer NOT NULL,
        version integer NOT NULL DEFAULT 1,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT ck_postings_status CHECK (status IN ('planned', 'applied', 'closed'))
      )`)
    await queryRunner.query(`CREATE INDEX ix_postings_user_sort ON postings (user_id, sort_order)`)

    await queryRunner.query(`
      CREATE TABLE stages (
        id varchar(64) PRIMARY KEY,
        posting_id varchar(64) NOT NULL REFERENCES postings(id) ON DELETE CASCADE,
        position integer NOT NULL,
        name varchar(100) NOT NULL,
        date date,
        result varchar(16) NOT NULL,
        CONSTRAINT ck_stages_result CHECK (result IN ('pending', 'passed', 'failed'))
      )`)
    await queryRunner.query(`CREATE INDEX ix_stages_posting_position ON stages (posting_id, position)`)

    await queryRunner.query(`
      CREATE TABLE requirements (
        id varchar(64) PRIMARY KEY,
        posting_id varchar(64) NOT NULL REFERENCES postings(id) ON DELETE CASCADE,
        position integer NOT NULL,
        kind varchar(16) NOT NULL,
        text text NOT NULL,
        experience text NOT NULL DEFAULT '',
        CONSTRAINT ck_requirements_kind CHECK (kind IN ('qualification', 'preferred', 'competency', 'duty'))
      )`)
    await queryRunner.query(`CREATE INDEX ix_requirements_posting_position ON requirements (posting_id, position)`)

    await queryRunner.query(`
      CREATE TABLE expected_questions (
        id varchar(64) PRIMARY KEY,
        posting_id varchar(64) NOT NULL REFERENCES postings(id) ON DELETE CASCADE,
        position integer NOT NULL,
        question text NOT NULL,
        note text NOT NULL DEFAULT ''
      )`)
    await queryRunner.query(`CREATE INDEX ix_expected_questions_posting_position ON expected_questions (posting_id, position)`)

    await queryRunner.query(`
      CREATE TABLE interview_rounds (
        id varchar(64) PRIMARY KEY,
        posting_id varchar(64) NOT NULL REFERENCES postings(id) ON DELETE CASCADE,
        position integer NOT NULL,
        name varchar(100) NOT NULL,
        date date
      )`)
    await queryRunner.query(`CREATE INDEX ix_interview_rounds_posting_position ON interview_rounds (posting_id, position)`)

    await queryRunner.query(`
      CREATE TABLE interview_questions (
        id varchar(64) PRIMARY KEY,
        round_id varchar(64) NOT NULL REFERENCES interview_rounds(id) ON DELETE CASCADE,
        position integer NOT NULL,
        question text NOT NULL,
        note text NOT NULL DEFAULT ''
      )`)
    await queryRunner.query(`CREATE INDEX ix_interview_questions_round_position ON interview_questions (round_id, position)`)
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    for (const table of [
      'interview_questions',
      'interview_rounds',
      'expected_questions',
      'requirements',
      'stages',
      'postings',
      'sessions',
      'login_identities',
      'users',
    ]) {
      await queryRunner.query(`DROP TABLE IF EXISTS ${table}`)
    }
  }
}
