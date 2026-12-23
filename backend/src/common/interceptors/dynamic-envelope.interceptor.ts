import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  UseInterceptors,
  applyDecorators,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { encodeDynamicEnvelope } from '../utils/dynamic-envelope.util';

@Injectable()
export class DynamicEnvelopeInterceptor implements NestInterceptor {
  intercept(_context: ExecutionContext, next: CallHandler): Observable<any> {
    return next.handle().pipe(
      map((data) => (data === undefined ? data : encodeDynamicEnvelope(data))),
    );
  }
}

export function DynamicEnvelope() {
  return applyDecorators(UseInterceptors(DynamicEnvelopeInterceptor));
}
