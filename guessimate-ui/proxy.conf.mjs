// API_URL points the dev server at another backend than the one on this machine's port 8080.
const target = process.env.API_URL ?? 'http://localhost:8080';

export default {
  '/api': {target, secure: false, changeOrigin: true, pathRewrite: {'^/api': ''}},
  '/ws': {target, secure: false, changeOrigin: true, ws: true},
};
