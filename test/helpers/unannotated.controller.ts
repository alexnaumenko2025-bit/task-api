import { Controller, Get } from '@nestjs/common';

/** A route whose author forgot about authentication. */
@Controller('unannotated')
export class UnannotatedController {
  @Get()
  read(): object {
    return { reached: true };
  }
}
