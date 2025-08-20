// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const productsCollection = db.collection('products')

/**
 * 获取单个商品详情云函数
 */
exports.main = async (event, context) => {
  const { productId } = event
  
  if (!productId) {
    return {
      success: false,
      message: '商品ID不能为空'
    }
  }
  
  try {
    const result = await productsCollection.doc(productId).get()
    
    if (!result.data) {
      return {
        success: false,
        message: '商品不存在'
      }
    }
    
    // 增加浏览量
    productsCollection.doc(productId).update({
      data: {
        views: db.command.inc(1)
      }
    }).catch(err => {
      console.error('更新浏览量失败:', err)
    })
    
    return {
      success: true,
      data: result.data,
      message: '获取商品详情成功'
    }
  } catch (error) {
    console.error('获取商品详情失败:', error)
    return {
      success: false,
      message: '获取商品详情失败',
      error: error.message
    }
  }
}