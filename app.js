// app.js
App({
  onLaunch() {
    // 检查云开发支持
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力')
      return
    }
    
    // 初始化云开发
    try {
      wx.cloud.init({
        env: 'cloud1-9gtckt3s570fc346', // 您的环境ID
        traceUser: true
      })
      console.log('云开发初始化成功')
      
      // 验证初始化结果
      setTimeout(() => {
        console.log('云开发环境信息:', wx.cloud)
      }, 1000)
    } catch (error) {
      console.error('云开发初始化失败:', error)
    }

    // 检查登录状态
    this.checkLoginStatus()
  },

  // 检查用户登录状态
  checkLoginStatus() {
    const userInfo = wx.getStorageSync('userInfo')
    if (userInfo && userInfo.openid) {
      this.globalData.userInfo = userInfo
      this.globalData.isLogin = true
    } else {
      this.globalData.isLogin = false
    }
  },

  /**
   * 全局权限检查 - 用户端页面权限验证
   * @param {Object} options - 配置选项
   * @param {boolean} options.requireLogin - 是否需要登录，默认true
   * @param {string} options.redirectUrl - 未登录时跳转的页面，默认'/pages/login/login'
   * @returns {boolean} 是否有权限访问
   */
  checkUserAuth(options = {}) {
    const { requireLogin = true, redirectUrl = '/pages/login/login' } = options
    
    if (!requireLogin) {
      return true
    }
    
    const userInfo = wx.getStorageSync('userInfo')
    
    if (!userInfo || !userInfo.openid) {
      console.log('用户未登录，跳转到登录页')
      wx.reLaunch({
        url: redirectUrl
      })
      return false
    }
    
    // 更新全局状态
    this.globalData.userInfo = userInfo
    this.globalData.isLogin = true
    
    return true
  },

  /**
   * 全局权限检查 - 商家端页面权限验证
   * @param {Object} options - 配置选项
   * @param {string} options.redirectUrl - 未登录时跳转的页面，默认'/pages/merchant/login'
   * @returns {boolean} 是否有权限访问
   */
  checkMerchantAuth(options = {}) {
    const { redirectUrl = '/pages/merchant/login' } = options
    
    const role = wx.getStorageSync('role')
    const merchantInfo = wx.getStorageSync('merchantInfo')
    
    if (role !== 'merchant' || !merchantInfo) {
      console.log('商家未登录或权限不足，跳转到商家登录页')
      wx.reLaunch({
        url: redirectUrl
      })
      return false
    }
    
    // 更新全局状态
    this.globalData.merchantInfo = merchantInfo
    this.globalData.isMerchantLogin = true
    
    return true
  },

  /**
   * 通用权限检查方法
   * @param {string} pageType - 页面类型：'user' | 'merchant' | 'public'
   * @param {Object} options - 配置选项
   * @returns {boolean} 是否有权限访问
   */
  checkPageAuth(pageType, options = {}) {
    switch (pageType) {
      case 'user':
        return this.checkUserAuth(options)
      case 'merchant':
        return this.checkMerchantAuth(options)
      case 'public':
      default:
        return true
    }
  },

  // 获取用户信息
  getUserInfo() {
    return new Promise((resolve, reject) => {
      if (this.globalData.userInfo) {
        resolve(this.globalData.userInfo)
      } else {
        wx.cloud.callFunction({
          name: 'getUserInfo'
        }).then(res => {
          this.globalData.userInfo = res.result
          this.globalData.isLogin = true
          wx.setStorageSync('userInfo', res.result)
          resolve(res.result)
        }).catch(reject)
      }
    })
  },

  // 退出登录
  logout() {
    this.globalData.userInfo = null
    this.globalData.isLogin = false
    wx.removeStorageSync('userInfo')
    wx.reLaunch({
      url: '/pages/login/login'
    })
  },

  /**
   * 商家退出登录
   */
  merchantLogout() {
    this.globalData.merchantInfo = null
    this.globalData.isMerchantLogin = false
    wx.removeStorageSync('merchantInfo')
    wx.removeStorageSync('role')  // 确保清除role字段
    wx.reLaunch({
      url: '/pages/merchant/login'
    })
  },

  globalData: {
    userInfo: null,
    isLogin: false,
    merchantInfo: null,
    isMerchantLogin: false,
    cartCount: 0
  }
})