// pages/login/login.js
const app = getApp()

Page({
  /**
   * 页面数据
   */
  data: {
    phoneNumber: '',
    verifyCode: '',
    codeCountdown: 0,
    canSendCode: false,
    canLogin: false,
    loginLoading: false,
    agreedToTerms: false
  },

  /**
   * 页面加载时检查登录状态
   */
  onLoad() {
    // 检查是否已登录
    if (app.globalData.isLogin) {
      this.redirectToHome()
    }
  },

  /**
   * 手机号输入处理
   */
  onPhoneInput(e) {
    const phoneNumber = e.detail.value
    this.setData({ phoneNumber })
    
    // 验证手机号格式
    const phoneRegex = /^1[3-9]\d{9}$/
    const canSendCode = phoneRegex.test(phoneNumber)
    
    this.setData({ canSendCode })
    this.validateForm()
  },

  /**
   * 验证码输入处理
   */
  onCodeInput(e) {
    this.setData({ verifyCode: e.detail.value })
    this.validateForm()
  },

  /**
   * 发送验证码
   */
  onSendCode() {
    if (!this.data.canSendCode || this.data.codeCountdown > 0) {
      return
    }

    // 调用云函数发送验证码
    wx.cloud.callFunction({
      name: 'sendSmsCode',
      data: {
        phone: this.data.phoneNumber
      }
    }).then(res => {
      if (res.result.success) {
        wx.showToast({
          title: '验证码已发送',
          icon: 'success'
        })
        
        // 开始倒计时
        this.startCountdown()
      } else {
        wx.showToast({
          title: res.result.message || '发送失败',
          icon: 'none'
        })
      }
    }).catch(err => {
      console.error('发送验证码失败:', err)
      wx.showToast({
        title: '发送失败，请重试',
        icon: 'none'
      })
    })
  },

  /**
   * 开始验证码倒计时
   */
  startCountdown() {
    let countdown = 60
    this.setData({ codeCountdown: countdown })
    
    const timer = setInterval(() => {
      countdown--
      this.setData({ codeCountdown: countdown })
      
      if (countdown <= 0) {
        clearInterval(timer)
      }
    }, 1000)
  },

  /**
   * 表单验证
   */
  validateForm() {
    const phoneRegex = /^1[3-9]\d{9}$/
    const canLogin = phoneRegex.test(this.data.phoneNumber) && 
                     this.data.verifyCode.length === 6 &&
                     this.data.agreedToTerms
    
    this.setData({ canLogin })
  },

  /**
   * 用户协议勾选切换
   */
  onAgreementToggle() {
    this.setData({ 
      agreedToTerms: !this.data.agreedToTerms 
    })
    this.validateForm()
  },

  /**
   * 显示用户协议
   */
  onShowTerms() {
    wx.showModal({
      title: '用户协议',
      content: '这里是用户协议的内容...',
      showCancel: false
    })
  },

  /**
   * 显示隐私政策
   */
  onShowPrivacy() {
    wx.showModal({
      title: '隐私政策',
      content: '这里是隐私政策的内容...',
      showCancel: false
    })
  },

  /**
   * 手机号验证码登录
   */
  onLogin() {
    if (!this.data.canLogin || this.data.loginLoading) {
      return
    }

    this.setData({ loginLoading: true })

    const loginData = {
      type: 'phone',
      phone: this.data.phoneNumber,
      code: this.data.verifyCode
    }

    // 调用云函数进行登录
    wx.cloud.callFunction({
      name: 'login',  // 修复：将 'userLogin' 改为 'login'
      data: loginData
    }).then(res => {
      this.setData({ loginLoading: false })
      
      if (res.result.success) {
        // 保存用户信息
        const userInfo = res.result.userInfo
        app.globalData.userInfo = userInfo
        app.globalData.isLogin = true
        wx.setStorageSync('userInfo', userInfo)
        
        wx.showToast({
          title: '登录成功',
          icon: 'success'
        })
        
        setTimeout(() => {
          this.redirectToHome()
        }, 1500)
      } else {
        wx.showToast({
          title: res.result.message || '登录失败',
          icon: 'none'
        })
      }
    }).catch(err => {
      console.error('登录失败:', err)
      this.setData({ loginLoading: false })
      wx.showToast({
        title: '登录失败，请重试',
        icon: 'none'
      })
    })
  },

  /**
   * 微信快速登录
   */
  onWechatLogin(e) {
    if (!this.data.agreedToTerms) {
      wx.showToast({
        title: '请先同意用户协议',
        icon: 'none'
      })
      return
    }

    if (e.detail.userInfo) {
      this.setData({ loginLoading: true })
      
      // 获取微信用户信息
      wx.cloud.callFunction({
        name: 'login',
        data: {
          type: 'wechatLogin',
          data: {
            userInfo: e.detail.userInfo
          }
        }
      }).then(res => {
        this.setData({ loginLoading: false })
        
        if (res.result.success) {
          // 保存用户信息
          const userInfo = res.result.userInfo
          app.globalData.userInfo = userInfo
          app.globalData.isLogin = true
          wx.setStorageSync('userInfo', userInfo)
          
          wx.showToast({
            title: '登录成功',
            icon: 'success'
          })
          
          setTimeout(() => {
            this.redirectToHome()
          }, 1500)
        } else {
          wx.showToast({
            title: res.result.message || '登录失败',
            icon: 'none'
          })
        }
      }).catch(err => {
        console.error('微信登录失败:', err)
        this.setData({ loginLoading: false })
        wx.showToast({
          title: '登录失败，请重试',
          icon: 'none'
        })
      })
    } else {
      wx.showToast({
        title: '需要授权才能登录',
        icon: 'none'
      })
    }
  },

  /**
   * 商家登录入口
   */
  onMerchantLogin() {
    wx.navigateTo({
      url: '/pages/merchant/login'
    })
  },

  /**
   * 跳转到首页
   */
  redirectToHome() {
    wx.switchTab({
      url: '/pages/index/index'
    })
  }
})