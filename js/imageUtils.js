/**
 * imageUtils.js
 * 업로드된 이미지를 HTML5 Canvas를 이용해 자동으로 리사이징하고 압축하여
 * localStorage의 용량을 아끼고 성능을 최적화하는 유틸리티
 */
const ImageUtils = {
  /**
   * 파일을 받아 리사이즈/압축된 Base64 DataURL 문자열을 반환
   * @param {File} file - 이미지 파일
   * @param {number} maxWidth - 최대 가로 픽셀 (기본 800)
   * @param {number} maxHeight - 최대 세로 픽셀 (기본 800)
   * @param {number} quality - 압축 퀄리티 (0.1 ~ 1.0, 기본 0.75)
   * @returns {Promise<string>} 압축된 Base64 Data URL
   */
  compressImage(file, maxWidth = 800, maxHeight = 800, quality = 0.75) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith('image/')) {
        return reject(new Error('이미지 파일만 업로드할 수 있습니다.'));
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          let width = img.width;
          let height = img.height;

          // 원본 비율 유지하면서 maxWidth, maxHeight 내로 스케일링
          if (width > height) {
            if (width > maxWidth) {
              height = Math.round((height * maxWidth) / width);
              width = maxWidth;
            }
          } else {
            if (height > maxHeight) {
              width = Math.round((width * maxHeight) / height);
              height = maxHeight;
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext('2d');
          // 부드러운 이미지 리샘플링
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, width, height);

          // JPEG 압축 Base64 반환
          const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
          resolve(compressedDataUrl);
        };

        img.onerror = () => {
          reject(new Error('이미지를 읽는 중 오류가 발생했습니다.'));
        };

        img.src = e.target.result;
      };

      reader.onerror = () => {
        reject(new Error('파일을 읽지 못했습니다.'));
      };

      reader.readAsDataURL(file);
    });
  }
};
