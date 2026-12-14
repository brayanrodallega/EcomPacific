import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { JwtPayload } from '../interfaces/jwt-payload.interface';

export const UsuarioActual = createParamDecorator(
  (dato: keyof JwtPayload | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const usuario = request.user as JwtPayload | undefined;
    return dato ? usuario?.[dato] : usuario;
  },
);
