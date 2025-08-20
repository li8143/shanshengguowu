const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

/**
 * 更新商品云函数（单商家版本）
 * 更新商品信息
 */
exports.main = async (event, context) => {
  const { productId, name, description, price, originalPrice, stock, category, images, unit, status } = event
  
  try {
    // 数据验证
    if (!productId) {
      return {
        success: false,
        error: '商品ID不能为空'
      }
    }
    
    // 构建更新数据
    const updateData = {
      updateTime: new Date()
    }
    
    if (name) updateData.name = name
    if (description !== undefined) updateData.description = description
    if (price) updateData.price = parseFloat(price)
    if (originalPrice) updateData.originalPrice = parseFloat(originalPrice)
    if (stock !== undefined) updateData.stock = parseInt(stock)
    if (category) updateData.category = category
    if (images) updateData.images = images
    if (unit) updateData.unit = unit
    if (status) updateData.status = status
    
    // 数据验证
    if (updateData.price && updateData.price <= 0) {
      return {
        success: false,
        error: '价格必须大于0'
      }
    }
    
    if (updateData.stock !== undefined && updateData.stock < 0) {
      return {
        success: false,
        error: '库存不能小于0'
      }
    }
    
    const result = await db.collection('products')
      .doc(productId)
      .update({
        data: updateData
      })
    
    return {
      success: true,
      data: {
        updated: result.stats.updated
      }
    }
  } catch (error) {
    console.error('更新商品失败:', error)
    return {
      success: false,
      error: error.message
    }
  }
}