import {
  BadRequestException,
  Injectable,
  type PipeTransform,
} from '@nestjs/common';
import { isTaskId } from '../validators/task-id.validator.js';

@Injectable()
export class ParseTaskIdPipe implements PipeTransform<string, string> {
  transform(value: string): string {
    if (!isTaskId(value)) {
      throw new BadRequestException('id must be a positive bigint');
    }
    return value;
  }
}
