import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put } from '@nestjs/common'
import { CurrentAuth, type AuthContext } from '../auth/auth-context.js'
import { ZodPipe } from '../common/zod.pipe.js'
import {
  createPostingSchema,
  reorderSchema,
  updatePostingSchema,
  type CreatePostingInput,
  type ReorderInput,
  type UpdatePostingInput,
} from './posting.schema.js'
import { PostingsService } from './postings.service.js'

/** 내 공고. 모든 경로가 로그인 필요(SessionGuard)이며 세션 사용자의 공고만 다룬다. */
@Controller('postings')
export class PostingsController {
  constructor(private readonly postings: PostingsService) {}

  @Get()
  async list(@CurrentAuth() auth: AuthContext) {
    return { postings: await this.postings.list(auth.userId) }
  }

  @Post()
  create(@CurrentAuth() auth: AuthContext, @Body(new ZodPipe(createPostingSchema)) body: CreatePostingInput) {
    return this.postings.create(auth.userId, body)
  }

  /** 직접 정렬 순서. ':id'보다 먼저 선언해 'order'가 공고 id로 읽히지 않게 한다. */
  @Put('order')
  @HttpCode(204)
  async reorder(@CurrentAuth() auth: AuthContext, @Body(new ZodPipe(reorderSchema)) body: ReorderInput) {
    await this.postings.reorder(auth.userId, body.ids)
  }

  @Get(':id')
  get(@CurrentAuth() auth: AuthContext, @Param('id') id: string) {
    return this.postings.get(auth.userId, id)
  }

  @Put(':id')
  update(@CurrentAuth() auth: AuthContext, @Param('id') id: string, @Body(new ZodPipe(updatePostingSchema)) body: UpdatePostingInput) {
    return this.postings.update(auth.userId, id, body)
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@CurrentAuth() auth: AuthContext, @Param('id') id: string) {
    await this.postings.remove(auth.userId, id)
  }
}
