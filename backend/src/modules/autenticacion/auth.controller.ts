import { Body, Controller, Get, Post, Req, Res, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { Config } from '@config/configuracion';
import { LoginDto } from './dto/login.dto';
import { AuthService } from './auth.service';

type AuthenticatedRequest = Request & { user: { id: number; email: string; nombre: string; rol: string } };
const cookieOptions = { httpOnly: true, secure: Config.isProduction, sameSite: 'lax' as const, path: '/' };

@ApiTags('Autenticación')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('login')
  @ApiOperation({ summary: 'Iniciar sesión' })
  async login(@Body() body: LoginDto, @Res({ passthrough: true }) response: Response) {
    const result = await this.auth.login(body);
    response.cookie('ecompacific_session', result.token, cookieOptions);
    return { user: result.user };
  }

  @Get('me')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: 'Consultar la sesión activa' })
  me(@Req() request: AuthenticatedRequest) {
    return { user: request.user };
  }

  @Post('logout')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: 'Cerrar sesión' })
  async logout(@Req() request: AuthenticatedRequest, @Res({ passthrough: true }) response: Response) {
    await this.auth.logout(request.user.id);
    response.clearCookie('ecompacific_session', cookieOptions);
    return { message: 'Sesión cerrada' };
  }
}
