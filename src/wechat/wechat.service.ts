import {
  BadGatewayException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';

interface JsCode2SessionResponse {
  openid?: string;
  session_key?: string;
  unionid?: string;
  errcode?: number;
  errmsg?: string;
}

interface AccessTokenResponse {
  access_token?: string;
  expires_in?: number;
  errcode?: number;
  errmsg?: string;
}

interface PhoneInfoResponse {
  errcode?: number;
  errmsg?: string;
  phone_info?: {
    phoneNumber?: string;
    purePhoneNumber?: string;
    countryCode?: string;
  };
}

@Injectable()
export class WechatService {
  private readonly logger = new Logger(WechatService.name);
  private accessToken: string | null = null;
  private accessTokenExpiresAt = 0;

  private get appId(): string {
    return process.env.WECHAT_APP_ID ?? '';
  }

  private get appSecret(): string {
    return process.env.WECHAT_APP_SECRET ?? '';
  }

  private get mockEnabled(): boolean {
    return process.env.WECHAT_MOCK === 'true' || !this.appId || !this.appSecret;
  }

  async code2Session(code: string): Promise<{ openid: string }> {
    this.logger.log(
      `[code2Session] mock=${this.mockEnabled} appId=${this.mask(this.appId)} codeLen=${code.length}`,
    );
    if (this.mockEnabled) {
      this.logger.warn('WECHAT_MOCK: 使用模拟 openid（未调真实微信）');
      return { openid: `mock_openid_${code.slice(0, 16)}` };
    }

    const url = new URL('https://api.weixin.qq.com/sns/jscode2session');
    url.searchParams.set('appid', this.appId);
    url.searchParams.set('secret', this.appSecret);
    url.searchParams.set('js_code', code);
    url.searchParams.set('grant_type', 'authorization_code');

    const data = (await this.fetchJson(url.toString())) as JsCode2SessionResponse;

    if (data.errcode || !data.openid) {
      this.logger.error(
        `[code2Session] 失败 errcode=${data.errcode} errmsg=${data.errmsg ?? 'unknown'}`,
      );
      throw new BadGatewayException('微信登录失败，请重试');
    }

    this.logger.log(`[code2Session] 成功 openid=${this.mask(data.openid)}`);
    return { openid: data.openid };
  }

  async getPhoneNumber(phoneCode: string): Promise<string> {
    this.logger.log(
      `[getPhoneNumber] mock=${this.mockEnabled} phoneCodeLen=${phoneCode.length}`,
    );
    if (this.mockEnabled) {
      this.logger.warn('WECHAT_MOCK: 使用模拟手机号（未调真实微信）');
      return `138${phoneCode.replace(/\D/g, '').slice(-8).padStart(8, '0')}`.slice(
        0,
        11,
      );
    }

    const accessToken = await this.getAccessToken();
    const url = `https://api.weixin.qq.com/wxa/business/getuserphonenumber?access_token=${accessToken}`;

    const data = (await this.fetchJson(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: phoneCode }),
    })) as PhoneInfoResponse;

    if (data.errcode || !data.phone_info?.phoneNumber) {
      this.logger.error(
        `[getPhoneNumber] 失败 errcode=${data.errcode} errmsg=${data.errmsg ?? 'unknown'}`,
      );
      throw new BadGatewayException('获取手机号失败，请重试');
    }

    const phone =
      data.phone_info.purePhoneNumber ?? data.phone_info.phoneNumber;
    this.logger.log(`[getPhoneNumber] 成功 phone=${this.maskPhone(phone)}`);
    return phone;
  }

  private mask(value: string): string {
    if (!value || value.length <= 8) return '***';
    return `${value.slice(0, 4)}...${value.slice(-4)}`;
  }

  private maskPhone(phone: string): string {
    if (!phone || phone.length < 7) return '***';
    return `${phone.slice(0, 3)}****${phone.slice(-4)}`;
  }

  private async getAccessToken(): Promise<string> {
    const now = Date.now();
    if (this.accessToken && now < this.accessTokenExpiresAt) {
      return this.accessToken;
    }

    const url = new URL('https://api.weixin.qq.com/cgi-bin/token');
    url.searchParams.set('grant_type', 'client_credential');
    url.searchParams.set('appid', this.appId);
    url.searchParams.set('secret', this.appSecret);

    const data = (await this.fetchJson(url.toString())) as AccessTokenResponse;

    if (data.errcode || !data.access_token) {
      throw new InternalServerErrorException('获取微信 access_token 失败');
    }

    this.accessToken = data.access_token;
    this.accessTokenExpiresAt = now + (data.expires_in ?? 7200) * 1000 - 60_000;
    return this.accessToken;
  }

  private async fetchJson(
    url: string,
    init?: RequestInit,
  ): Promise<Record<string, unknown>> {
    const res = await fetch(url, init);
    if (!res.ok) {
      throw new BadGatewayException('微信服务暂不可用');
    }
    return (await res.json()) as Record<string, unknown>;
  }
}
