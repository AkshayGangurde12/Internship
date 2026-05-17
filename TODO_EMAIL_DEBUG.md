# Email verification fix (tracking)

- [x] Determine verification link points to React frontend `/verify-email...`
- [x] Add `VerifyEmailPage.jsx` that reads `token` and calls backend `GET /api/auth/verify-email`
- [x] Wire `/verify-email/:token` and `/verify-email` routes in `src/App.jsx`
- [x] Ensure frontend uses backend port `5000` for auth requests
- [x] Fix verification redirect flow to `/login`
- [ ] (Next) Ensure backend `verify-email` response matches UI expectations (returns `{success:true}`)
- [ ] (Next) Restart Vite + backend and re-test by clicking verification link from email

