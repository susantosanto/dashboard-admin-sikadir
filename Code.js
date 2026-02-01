const LOGO_FILE_ID = '1yr6jLCfXuUTBvod9YGgOUHQKSz27ZjFU';

function doGet(e) {
  const template = HtmlService.createTemplateFromFile('Dashboard');
  
  // Create a public URL for the logo. Note: The file must be publicly accessible ("Anyone with the link").
  template.logoUrl = `https://drive.google.com/uc?export=view&id=${LOGO_FILE_ID}`;
  
  return template
    .evaluate()
    .setTitle('SIKADIR - Admin Dashboard')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1.0');
}
