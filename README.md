# Coldmail Backend

1. Copy .env.example -> .env and fill values
2. npm install
3. npm run dev   # development with nodemon
4. npm start     # production

Endpoints:
- GET /health
- POST /upload  (multipart form: file field name "file")

Excel format: first sheet rows must include columns: name, email, subject
