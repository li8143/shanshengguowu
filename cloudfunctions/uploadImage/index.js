const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

/**
 * 图片上传处理云函数
 * 处理图片上传和获取临时链接
 */
exports.main = async (event, context) => {
  const { action, fileID, filePath } = event
  
  try {
    switch (action) {
      case 'getTempFileURL':
        // 获取临时文件链接
        if (!fileID) {
          return {
            success: false,
            error: 'fileID不能为空'
          }
        }
        
        const result = await cloud.getTempFileURL({
          fileList: [fileID]
        })
        
        return {
          success: true,
          data: {
            tempFileURL: result.fileList[0].tempFileURL
          }
        }
        
      case 'deleteFile':
        // 删除文件
        if (!fileID) {
          return {
            success: false,
            error: 'fileID不能为空'
          }
        }
        
        const deleteResult = await cloud.deleteFile({
          fileList: [fileID]
        })
        
        return {
          success: true,
          data: {
            deleted: deleteResult.fileList[0].status === 0
          }
        }
        
      default:
        return {
          success: false,
          error: '不支持的操作类型'
        }
    }
  } catch (error) {
    console.error('图片处理失败:', error)
    return {
      success: false,
      error: error.message
    }
  }
}