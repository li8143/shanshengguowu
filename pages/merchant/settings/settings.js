// pages/merchant/settings/settings.js
const app = getApp()

Page({
  /**
   * 页面的初始数据
   */
  data: {
    merchantInfo: {}
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    // 检查商家权限
    if (!app.checkMerchantAuth()) {
      return
    }
    
    // 获取商家信息
    this.setData({
      merchantInfo: app.globalData.merchantInfo || {}
    })
  },

  /**
   * 切换到用户端
   */
  onSwitchToUser() {
    wx.showModal({
      title: '切换到用户端',
      content: '确定要切换到用户端吗？',
      confirmText: '确定',
      cancelText: '取消',
      success: (res) => {
        if (res.confirm) {
          // 切换到用户端首页
          wx.reLaunch({
            url: '/pages/index/index'
          })
        }
      }
    })
  },

  /**
   * 账户设置
   */
  onAccountSettings() {
    wx.showToast({
      title: '功能开发中',
      icon: 'none'
    })
  },

  /**
   * 通知设置
   */
  onNotificationSettings() {
    wx.showToast({
      title: '功能开发中',
      icon: 'none'
    })
  },

  /**
   * 数据导出
   */
  onDataExport() {
    wx.showToast({
      title: '功能开发中',
      icon: 'none'
    })
  },

  /**
   * 帮助中心
   */
  onHelp() {
    wx.showToast({
      title: '功能开发中',
      icon: 'none'
    })
  },

  /**
   * 关于我们
   */
  onAbout() {
    wx.showToast({
      title: '功能开发中',
      icon: 'none'
    })
  },

  /**
   * 退出登录
   */
  onLogout() {
    wx.showModal({
      title: '确认退出',
      content: '确定要退出商家登录吗？',
      confirmText: '确定',
      cancelText: '取消',
      success: (res) => {
        if (res.confirm) {
          // 调用 app.js 中的商家退出登录方法
          app.merchantLogout()
        }
      }
    })
  }
})