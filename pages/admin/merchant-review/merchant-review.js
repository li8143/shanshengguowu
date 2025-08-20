// pages/admin/merchant-review/merchant-review.js
Page({
  data: {
    applications: [],
    loading: false,
    currentTab: 'pending', // pending, approved, rejected
    selectedApp: null,
    showDetail: false,
    reviewReason: ''
  },

  onLoad() {
    this.loadApplications()
  },

  /**
   * 切换标签页
   */
  onTabChange(e) {
    const { tab } = e.currentTarget.dataset
    this.setData({ currentTab: tab })
    this.loadApplications()
  },

  /**
   * 加载申请列表
   */
  async loadApplications() {
    this.setData({ loading: true })
    
    try {
      const result = await wx.cloud.callFunction({
        name: 'adminMerchantReview',
        data: {
          action: 'getApplications',
          status: this.data.currentTab
        }
      })
      
      if (result.result.success) {
        this.setData({
          applications: result.result.data
        })
      } else {
        wx.showToast({
          title: result.result.message || '加载失败',
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('加载申请列表失败:', error)
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      })
    } finally {
      this.setData({ loading: false })
    }
  },

  /**
   * 查看申请详情
   */
  onViewDetail(e) {
    const { app } = e.currentTarget.dataset
    this.setData({
      selectedApp: app,
      showDetail: true
    })
  },

  /**
   * 关闭详情
   */
  onCloseDetail() {
    this.setData({
      showDetail: false,
      selectedApp: null,
      reviewReason: ''
    })
  },

  /**
   * 审核通过
   */
  async onApprove() {
    await this.reviewApplication('approved', '审核通过')
  },

  /**
   * 审核拒绝
   */
  onReject() {
    wx.showModal({
      title: '拒绝申请',
      content: '请输入拒绝原因',
      editable: true,
      success: (res) => {
        if (res.confirm && res.content) {
          this.reviewApplication('rejected', res.content)
        }
      }
    })
  },

  /**
   * 执行审核
   */
  async reviewApplication(status, reason) {
    if (!this.data.selectedApp) return
    
    wx.showLoading({ title: '处理中...' })
    
    try {
      const result = await wx.cloud.callFunction({
        name: 'adminMerchantReview',
        data: {
          action: 'reviewApplication',
          applicationId: this.data.selectedApp._id,
          status: status,
          reason: reason
        }
      })
      
      wx.hideLoading()
      
      if (result.result.success) {
        wx.showToast({
          title: '审核完成',
          icon: 'success'
        })
        
        this.onCloseDetail()
        this.loadApplications()
      } else {
        wx.showToast({
          title: result.result.message || '审核失败',
          icon: 'none'
        })
      }
    } catch (error) {
      wx.hideLoading()
      console.error('审核失败:', error)
      wx.showToast({
        title: '审核失败',
        icon: 'none'
      })
    }
  }
})