export class WechatLoginDto {
  /** wx.login() 返回的 code */
  code: string;

  /** getPhoneNumber 返回的 code */
  phoneCode: string;

  /** 可选昵称，新用户注册时使用 */
  nickname?: string;
}
