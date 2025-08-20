// pages/merchant/login.js
const app = getApp()

Page({
  data: {
    formData: {
      username: '',
      password: ''
    },
    showPassword: false,
    rememberPassword: false,
    loading: false,
    canLogin: false
  },

  onLoad(options) {
    console.log('商家登录页面加载')
    
    // 临时注释掉云函数调用，避免初始化错误
    // this.checkMerchantLogin()
    
    // 加载记住的密码
    this.loadRememberedPassword()
    
    console.log('页面数据:', this.data)
  },

  onShow() {
    // 重置登录状态
    this.setData({ loading: false })
  },

  /**
   * 检查商家登录状态
   */
  checkMerchantLogin() {
    const merchantInfo = wx.getStorageSync('merchantInfo')
    if (merchantInfo && merchantInfo.token) {
      // 验证token是否有效
      wx.cloud.callFunction({
        name: 'merchantAuth',  // 确保云函数名称正确
        data: {
          action: 'verifyToken',  // 添加 action 参数
          token: merchantInfo.token
        }
      }).then(res => {
        if (res.result.success) {
          // token有效，直接跳转到商家后台
          app.globalData.merchantInfo = merchantInfo
          app.globalData.isMerchantLogin = true
          
          // 🔥 修复：保存role字段
          wx.setStorageSync('role', 'merchant')
          
          wx.reLaunch({
            url: '/pages/merchant/dashboard/dashboard'
          })
        } else {
          // token无效，清除本地存储
          wx.removeStorageSync('merchantInfo')
          wx.removeStorageSync('role')
        }
      }).catch(err => {
        console.error('验证token失败:', err)
        wx.removeStorageSync('merchantInfo')
        wx.removeStorageSync('role')
      })
    }
  },

  // 加载记住的密码
  loadRememberedPassword() {
    const savedAccount = wx.getStorageSync('merchantAccount')
    if (savedAccount) {
      this.setData({
        formData: {
          username: savedAccount.username || '',
          password: savedAccount.password || ''
        },
        rememberPassword: true
      })
      
      this.checkCanLogin()
    }
  },

  // 输入框变化
  onInputChange(e) {
    const field = e.currentTarget.dataset.field
    const value = e.detail.value
    
    this.setData({
      [`formData.${field}`]: value
    })
    
    this.checkCanLogin()
  },

  // 检查是否可以登录
  checkCanLogin() {
    const { username, password } = this.data.formData
    const canLogin = username.trim().length > 0 && password.trim().length > 0
    
    this.setData({ canLogin })
  },

  // 切换密码显示
  onTogglePassword() {
    this.setData({
      showPassword: !this.data.showPassword
    })
  },

  // 切换记住密码
  onToggleRemember() {
    this.setData({
      rememberPassword: !this.data.rememberPassword
    })
  },

  // 忘记密码
  onForgotPassword() {
    wx.showModal({
      title: '忘记密码',
      content: '请联系管理员重置密码\n客服电话：400-123-4567',
      confirmText: '联系客服',
      cancelText: '取消',
      success: (res) => {
        if (res.confirm) {
          wx.makePhoneCall({
            phoneNumber: '400-123-4567'
          })
        }
      }
    })
  },

  // 登录
  /**
   * 商家登录处理
   */
  onLogin() {
    if (!this.data.canLogin || this.data.loading) {
      return
    }
    
    const { username, password } = this.data.formData
    
    // 基本验证
    if (!username.trim()) {
      wx.showToast({
        title: '请输入商家账号',
        icon: 'none'
      })
      return
    }
    
    if (!password.trim()) {
      wx.showToast({
        title: '请输入登录密码',
        icon: 'none'
      })
      return
    }
    
    this.setData({ loading: true })
    
    // 调用云函数进行登录
    wx.cloud.callFunction({
      name: 'merchantAuth',  // 确保云函数名称正确
      data: {
        action: 'login',     // 添加 action 参数
        username: username.trim(),
        password: password.trim()
      }
    }).then(res => {
      this.setData({ loading: false })
      
      if (res.result.success) {
        const merchantInfo = res.result.data
        
        // 保存商家信息到全局和本地
        app.globalData.merchantInfo = merchantInfo
        app.globalData.isMerchantLogin = true
        wx.setStorageSync('merchantInfo', merchantInfo)
        
        // 🔥 修复：保存role字段
        wx.setStorageSync('role', 'merchant')
        
        // 记住密码
        if (this.data.rememberPassword) {
          wx.setStorageSync('merchantAccount', {
            username: username.trim(),
            password: password.trim()
          })
        } else {
          wx.removeStorageSync('merchantAccount')
        }
        
        wx.showToast({
          title: '登录成功',
          icon: 'success'
        })
        
        // 跳转到商家后台
        setTimeout(() => {
          wx.reLaunch({
            url: '/pages/merchant/dashboard/dashboard'
          })
        }, 1500)
        
      } else {
        wx.showToast({
          title: res.result.message || '登录失败',
          icon: 'none'
        })
      }
    }).catch(err => {
      this.setData({ loading: false })
      console.error('登录失败:', err)
      wx.showToast({
        title: '登录失败，请重试',
        icon: 'none'
      })
    })
  },

  // 注册
  /**
   * 商家注册处理
   */
  onRegister() {
    // 临时方案：直接跳转到注册页面
    wx.navigateTo({
      url: '/pages/merchant/register/register'
    })
    
    // 原有的云函数逻辑（注释掉用于测试）
    /*
    wx.cloud.callFunction({
      name: 'merchantAuth',
      data: {
        action: 'getApplicationStatus'
      }
    }).then(res => {
      if (res.result.success && res.result.data.hasApplication) {
        const { status, companyName } = res.result.data
        let content = ''
        
        switch (status) {
          case 'pending':
            content = `您的商家申请（${companyName}）正在审核中，请耐心等待。`
            break
          case 'approved':
            content = `您的商家申请（${companyName}）已通过审核，请联系客服获取登录账号。`
            break
          case 'rejected':
            content = `您的商家申请（${companyName}）未通过审核，您可以重新提交申请。`
            break
        }
        
        wx.showModal({
          title: '申请状态',
          content: content,
          confirmText: status === 'rejected' ? '重新申请' : '确定',
          success: (modalRes) => {
            if (modalRes.confirm && status === 'rejected') {
              wx.navigateTo({
                url: '/pages/merchant/register/register'
              })
            }
          }
        })
      } else {
        // 没有申请记录，跳转到注册页面
        wx.navigateTo({
          url: '/pages/merchant/register/register'
        })
      }
    }).catch(err => {
      console.error('查询申请状态失败:', err)
      // 出错时显示原来的提示
      wx.showModal({
        title: '商家注册',
        content: '商家注册需要提供营业执照等资质材料，请联系客服进行注册申请。\n\n客服电话：400-123-4567\n客服微信：shanshengguowu',
        confirmText: '联系客服',
        cancelText: '取消',
        success: (res) => {
          if (res.confirm) {
            this.onContactService()
          }
        }
      })
    })
    */
  },

  // 用户端登录
  onUserLogin() {
    wx.reLaunch({
      url: '/pages/login/login'
    })
  },

  // 联系客服
  onContactService() {
    wx.showActionSheet({
      itemList: ['拨打客服电话', '复制客服微信'],
      success: (res) => {
        if (res.tapIndex === 0) {
          wx.makePhoneCall({
            phoneNumber: '400-123-4567'
          })
        } else if (res.tapIndex === 1) {
          wx.setClipboardData({
            data: 'shanshengguowu',
            success: () => {
              wx.showToast({
                title: '客服微信已复制',
                icon: 'success'
              })
            }
          })
        }
      }
    })
  },

  /**
   * 帮助中心
   * 展示常见问题说明弹窗
   */
  onHelp() {
    wx.showModal({
      title: '帮助中心',
      content: '常见问题：\n\n1. 如何注册商家账号？\n请联系客服提供相关资质材料\n\n2. 忘记密码怎么办？\n请联系客服重置密码\n\n3. 如何上传商品？\n登录后台，进入商品管理页面\n\n4. 订单如何处理？\n在订单管理页面查看和处理订单',
      confirmText: '知道了'
    })
  },

  /**
   * 页面分享
   * 返回分享的标题、路径和图片
   */
  onShareAppMessage() {
    return {
      title: '山生果物商家后台',
      path: '/pages/merchant/login',
      imageUrl: '/images/share-merchant.png'
    }
  }
})


