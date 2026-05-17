# TODO

## Task: Fix sign in error (Failed to send verification email)

- [x] Inspect frontend `src/components/Login.jsx` for verification-email request details
- [x] Inspect backend `backend/routes/auth.js` for nodemailer + verification-email endpoint behavior
- [ ] Ensure backend env vars exist and are loaded: `EMAIL_USER`, `EMAIL_PASS`, `FRONTEND_URL`
- [ ] If using Gmail, set `EMAIL_PASS` to a Gmail **App Password** (not normal password)
- [ ] Restart backend after updating env vars
- [ ] Verify resend endpoint usage (frontend should call `/api/auth/resend-verification`)
- [ ] Re-test signup: should send verification email without throwing 500

