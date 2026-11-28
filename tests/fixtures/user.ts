export const user = {
  info: { is_super: false, buttons: [] as string[] },
  language: 'en',
  accessToken: '',
  refreshToken: '',
  tokenExpiresAt: 0,
  setToken(access: string, refresh: string, expiresIn?: number) {
    this.accessToken = access
    this.refreshToken = refresh
    this.tokenExpiresAt = expiresIn == null ? 0 : Date.now() + expiresIn * 1000
  },
  logOut() {
    this.accessToken = ''
    this.refreshToken = ''
    this.tokenExpiresAt = 0
  }
}

export const useUserStore = () => user
