// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const productsCollection = db.collection('products')

/**
 * 更新商品状态云函数
 */
exports.main = async (event, context) => {
  const { productId, status } = event
  
  if (!productId) {
    return {
      success: false,
      message: '商品ID不能为空'
    }
  }
  
  if (!status || !['active', 'inactive'].includes(status)) {
    return {
      success: false,
      message: '商品状态无效，必须是 active 或 inactive'
    }
  }
  
  try {
    // 检查商品是否存在
    const productResult = await productsCollection.doc(productId).get()
    
    if (!productResult.data) {
      return {
        success: false,
        message: '商品不存在'
      }
    }
    
    const result = await productsCollection.doc(productId).update({
      data: {
        status: status,
        updateTime: db.serverDate()
      }
    })
    
    return {
      success: true,
      data: result,
      message: `商品${status === 'active' ? '上架' : '下架'}成功`
    }
  } catch (error) {
    console.error('更新商品状态失败:', error)
    return {
      success: false,
      message: '更新商品状态失败',
      error: error.message
    }
  }
}