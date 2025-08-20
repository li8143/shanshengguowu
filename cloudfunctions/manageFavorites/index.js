const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

/**
 * 收藏管理云函数
 * 支持添加、删除、查询收藏
 */
exports.main = async (event, context) => {
  const { action, productId } = event
  const wxContext = cloud.getWXContext()
  const userOpenId = wxContext.OPENID
  
  try {
    switch (action) {
      case 'add':
        // 添加收藏
        if (!productId) {
          return {
            success: false,
            error: '商品ID不能为空'
          }
        }
        
        // 检查是否已收藏
        const existResult = await db.collection('favorites')
          .where({
            userOpenId,
            productId
          })
          .get()
        
        if (existResult.data.length > 0) {
          return {
            success: false,
            error: '商品已在收藏列表中'
          }
        }
        
        const addResult = await db.collection('favorites').add({
          data: {
            userOpenId,
            productId,
            createTime: new Date()
          }
        })
        
        return {
          success: true,
          data: {
            favoriteId: addResult._id
          }
        }
        
      case 'remove':
        // 删除收藏
        if (!productId) {
          return {
            success: false,
            error: '商品ID不能为空'
          }
        }
        
        const removeResult = await db.collection('favorites')
          .where({
            userOpenId,
            productId
          })
          .remove()
        
        return {
          success: true,
          data: {
            removed: removeResult.stats.removed
          }
        }
        
      case 'list':
        // 获取收藏列表
        const listResult = await db.collection('favorites')
          .where({
            userOpenId
          })
          .orderBy('createTime', 'desc')
          .get()
        
        return {
          success: true,
          data: {
            favorites: listResult.data
          }
        }
        
      case 'check':
        // 检查是否已收藏
        if (!productId) {
          return {
            success: false,
            error: '商品ID不能为空'
          }
        }
        
        const checkResult = await db.collection('favorites')
          .where({
            userOpenId,
            productId
          })
          .get()
        
        return {
          success: true,
          data: {
            isFavorited: checkResult.data.length > 0
          }
        }
        
      default:
        return {
          success: false,
          error: '不支持的操作类型'
        }
    }
  } catch (error) {
    console.error('收藏管理失败:', error)
    return {
      success: false,
      error: error.message
    }
  }
}