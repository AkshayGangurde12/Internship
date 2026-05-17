// import React, { useState } from "react";
// import logo from "../assets/image.png";

// const Login = () => {
//   const [isSignIn, setIsSignIn] = useState(true);

//   return (
//     <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
//       <div className="flex flex-col md:flex-row w-full max-w-4xl rounded-xl shadow-lg overflow-hidden">

//         {/* Left panel */}
//         <div className="w-full md:w-1/2 bg-white flex flex-col items-center justify-center p-8">
//           <img
//             src={logo}
//             alt="Kgamify Logo"
//             className="w-24 h-24 md:w-28 md:h-28 mb-4"
//           />
//           <h2 className="text-2xl md:text-4xl font-semibold text-center text-gray-800">
//             Welcome to <span className="text-orange-500">Kgamify</span>
//           </h2>
//         </div>

//         {/* Right panel */}
//         <div className="w-full md:w-1/2 bg-orange-400 p-6 md:p-8">
//           <h2 className="text-xl md:text-2xl font-bold mb-6 text-center text-white">
//             {isSignIn ? "Login to your account" : "Create a new account"}
//           </h2>

//           <form className="flex flex-col gap-4">
//             {!isSignIn && (
//               <input
//                 type="text"
//                 placeholder="Full Name"
//                 className="border text-gray-800 border-gray-300 bg-amber-50 p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
//               />
//             )}
//             <input
//               type="email"
//               placeholder="Email"
//               className="border text-gray-800 border-gray-300 bg-amber-50 p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
//             />
//             <input
//               type="password"
//               placeholder="Password"
//               className="border text-gray-800 border-gray-300 bg-amber-50 p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
//             />
//             <button
//               type="submit"
//               className="bg-blue-600 text-white p-3 rounded-lg hover:bg-blue-700 transition"
//             >
//               {isSignIn ? "Login" : "Sign Up"}
//             </button>
//           </form>

//           <div className="my-4 flex items-center justify-between">
//             <hr className="w-1/3 border-gray-300" />
//             <span className="text-white text-sm">OR</span>
//             <hr className="w-1/3 border-gray-300" />
//           </div>

//           <button
//             className="flex items-center justify-center gap-3 border border-gray-300 py-2 rounded-lg w-full bg-white hover:bg-gray-100 transition"
//             onClick={(e) => e.preventDefault()}
//           >
//             <img
//               src="https://www.svgrepo.com/show/355037/google.svg"
//               alt="Google"
//               className="w-5 h-5"
//             />
//             <span className="text-white">Continue with Google</span>
//           </button>

//           <div className="mt-6 text-center text-sm text-white">
//             {isSignIn ? "Don't have an account?" : "Already have an account?"}{" "}
//             <button
//               className="font-semibold underline"
//               onClick={() => setIsSignIn(!isSignIn)}
//             >
//               {isSignIn ? "Sign Up" : "Login"}
//             </button>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// };

// export default Login;


// // // 2rd code

// import "./style/Login.css";
// import React, { useState } from "react";
// import "react-phone-input-2/lib/style.css";
// import PhoneInput from "react-phone-input-2";
// import logo from "../assets/image.png";

// const Login = () => {
//   const [isSignIn, setIsSignIn] = useState(true);
//   const [showVerificationMessage, setShowVerificationMessage] = useState(false);
//   const [formData, setFormData] = useState({
//     companyName: "",
//     Name: "",
//     mobileNo: "", // Initialize mobileNo in your state
//     Email: "",
//     password: "",
//     confirmPassword: "",
//     email: "",
//     loginPassword: "",
//   });

//   // Handle input change for regular form fields
//   const handleInputChange = (e) => {
//     const { name, value } = e.target;
//     setFormData((prev) => ({
//       ...prev,
//       [name]: value,
//     }));
//   };

//   // Handle phone number change specifically for PhoneInput
//   const handlePhoneChange = (value) => {
//     setFormData((prev) => ({
//       ...prev,
//       mobileNo: value,
//     }));
//   };

//   const handleSubmit = (e) => {
//     e.preventDefault();

//     if (!isSignIn) {
//       if (formData.password !== formData.confirmPassword) {
//         alert("Passwords don't match!");
//         return;
//       }
//       setShowVerificationMessage(true);
//       console.log("Sending verification email to:", formData.Email);
//     } else {
//       console.log("Login attempt:", formData.email, formData.loginPassword);
//     }
//   };

//   if (showVerificationMessage) {
//     return (
//       <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
//         {/* Verification Message UI (unchanged) */}
//         <div className="w-full max-w-md bg-white rounded-xl shadow-lg p-8 text-center">
//           <div className="mb-6">
//             <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
//               <svg
//                 className="w-8 h-8 text-green-500"
//                 fill="none"
//                 stroke="currentColor"
//                 viewBox="0 0 24 24"
//               >
//                 <path
//                   strokeLinecap="round"
//                   strokeLinejoin="round"
//                   strokeWidth="2"
//                   d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
//                 ></path>
//               </svg>
//             </div>
//             <h2 className="text-2xl font-bold text-gray-800 mb-2">
//               Verification Email Sent!
//             </h2>
//             <p className="text-gray-600 mb-4">
//               We've sent a verification email to:
//             </p>
//             <p className="font-semibold text-orange-500 mb-6">
//               {formData.Email}
//             </p>
//           </div>

//           <div className="bg-blue-50 border-l-4 border-blue-400 p-4 mb-6">
//             <div className="flex">
//               <div className="flex-shrink-0">
//                 <svg
//                   className="h-5 w-5 text-blue-400"
//                   viewBox="0 0 20 20"
//                   fill="currentColor"
//                 >
//                   <path
//                     fillRule="evenodd"
//                     d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
//                     clipRule="evenodd"
//                   />
//                 </svg>
//               </div>
//               <div className="ml-3">
//                 <p className="text-sm text-blue-700">
//                   <strong>Next Steps:</strong>
//                   <br />
//                   1. Check your email inbox (including spam/junk folder)
//                   <br />
//                   2. Click the verification link in the email
//                   <br />
//                   3. Complete your registration process
//                 </p>
//               </div>
//             </div>
//           </div>

//           <div className="space-y-3">
//             <button
//               onClick={() => {
//                 alert("Verification email resent!");
//               }}
//               className="w-full bg-orange-500 text-white py-2 px-4 rounded-lg hover:bg-orange-600 transition"
//             >
//               Resend Verification Email
//             </button>

//             <button
//               onClick={() => {
//                 setShowVerificationMessage(false);
//                 setIsSignIn(true);
//                 setFormData({
//                   companyName: "",
//                   Name: "",
//                   mobileNo: "",
//                   Email: "",
//                   password: "",
//                   confirmPassword: "",
//                   email: "",
//                   loginPassword: "",
//                 });
//               }}
//               className="w-full bg-gray-200 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-300 transition"
//             >
//               Back to Login
//             </button>
//           </div>
//         </div>
//       </div>
//     );
//   }

//   return (
//     <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
//       <div className="flex flex-col md:flex-row w-full max-w-4xl rounded-xl shadow-lg overflow-hidden">
//         <div className="w-full md:w-1/2 bg-white flex flex-col items-center justify-center p-8">
//           <img
//             src={logo}
//             alt="Kgamify Logo"
//             className="w-24 h-24 md:w-28 md:h-28 mb-4"
//           />

//           <h2 className="text-2xl md:text-4xl font-semibold text-center text-gray-800">
//             Welcome to <span className="text-orange-500">kGamify</span>
//           </h2>
//         </div>

//         <div className="w-full md:w-1/2 bg-orange-400 p-6 md:p-8">
//           <h2 className="text-xl md:text-2xl font-bold mb-6 text-center text-white">
//             {isSignIn ? "Login to your account" : "Create a new account"}
//           </h2>

//           <div className="flex flex-col gap-4">
//             {!isSignIn ? (
//               // Sign Up Form
//               <>
//                 <input
//                   type="text"
//                   name="companyName"
//                   placeholder="Company Name"
//                   value={formData.companyName}
//                   onChange={handleInputChange}
//                   className="border text-gray-800 border-gray-300 bg-amber-50 p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
//                   required
//                 />
//                 <input
//                   type="text"
//                   name="Name"
//                   placeholder="Name"
//                   value={formData.Name}
//                   onChange={handleInputChange}
//                   className="border text-gray-800 border-gray-300 bg-amber-50 p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
//                   required
//                 />
                
// <PhoneInput
//   country={"in"}
//   value={formData.mobileNo}
//   onChange={handlePhoneChange}
//   placeholder="Mobile Number"
//   inputClass="phone-input-field"
//   containerClass="phone-input-container"
//   buttonClass="phone-input-button"
//   dropdownClass="phone-dropdown"
//   inputProps={{
//     name: "mobileNo",
//     required: true,
//   }}
//   countryCodeEditable={false}
//   enableSearch={true}
//   searchClass="phone-search"
// />

//                 {/* <PhoneInput
//   country={"in"}
//   value={formData.mobileNo}
//   onChange={handlePhoneChange}
//   placeholder="Mobile Number" // Optional: provides a hint to the user
//   inputClass="!w-full !p-3 !bg-amber-50 !border !border-gray-300 !rounded-lg"
//   containerClass="!rounded-lg"
//   buttonClass="!border !border-gray-300 !rounded-l-lg"
//   inputProps={{
//     name: "mobileNo",
//     required: true,
//   }}
// /> */}
//                 <input
//                   type="email"
//                   name="Email"
//                   placeholder="Email"
//                   value={formData.Email}
//                   onChange={handleInputChange}
//                   className="border text-gray-800 border-gray-300 bg-amber-50 p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
//                   required
//                 />
//                 <input
//                   type="password"
//                   name="password"
//                   placeholder="Password"
//                   value={formData.password}
//                   onChange={handleInputChange}
//                   className="border text-gray-800 border-gray-300 bg-amber-50 p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
//                   required
//                 />
//                 <input
//                   type="password"
//                   name="confirmPassword"
//                   placeholder="Confirm Password"
//                   value={formData.confirmPassword}
//                   onChange={handleInputChange}
//                   className="border text-gray-800 border-gray-300 bg-amber-50 p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
//                   required
//                 />
//               </>
//             ) : (
//               // Sign In Form
//               <>
//                 <input
//                   type="email"
//                   name="email"
//                   placeholder="Email"
//                   value={formData.email}
//                   onChange={handleInputChange}
//                   className="border text-gray-800 border-gray-300 bg-amber-50 p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
//                   required
//                 />
//                 <input
//                   type="password"
//                   name="loginPassword"
//                   placeholder="Password"
//                   value={formData.loginPassword}
//                   onChange={handleInputChange}
//                   className="border text-gray-800 border-gray-300 bg-amber-50 p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
//                   required
//                 />
//               </>
//             )}

//             <button
//               onClick={handleSubmit}
//               className="bg-blue-600 text-white p-3 rounded-lg hover:bg-blue-700 transition font-medium"
//             >
//               {isSignIn ? "Login" : "Sign Up"}
//             </button>
//           </div>

//           <div className="mt-6 text-center text-sm text-white">
//             {isSignIn ? "Don't have an account?" : "Already have an account?"}{" "}
//             <button
//               className="font-semibold underline hover:text-yellow-200 transition"
//               onClick={() => setIsSignIn(!isSignIn)}
//             >
//               {isSignIn ? "Sign Up" : "Login"}
//             </button>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// };

// export default Login;


// 3rd code 

import "./style/Login.css";
import React, { useState } from "react";
import { useNavigate } from 'react-router-dom';



import "react-phone-input-2/lib/style.css";
import PhoneInput from "react-phone-input-2";
import logo from "../assets/image.png";

const Login = () => {
  const navigate = useNavigate();
  const [isSignIn, setIsSignIn] = useState(true);
  const [showVerificationMessage, setShowVerificationMessage] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  
  const [formData, setFormData] = useState({
    companyName: "",
    Name: "",
    mobileNo: "",
    Email: "",
    password: "",
    confirmPassword: "",
    email: "",
    loginPassword: "",
  });

  // Handle input change for regular form fields
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Handle phone number change specifically for PhoneInput
  const handlePhoneChange = (value) => {
    setFormData((prev) => ({
      ...prev,
      mobileNo: value,
    }));
  };

  // Password visibility toggle functions
  const togglePasswordVisibility = () => setShowPassword(!showPassword);
  const toggleConfirmPasswordVisibility = () => setShowConfirmPassword(!showConfirmPassword);
  const toggleLoginPasswordVisibility = () => setShowLoginPassword(!showLoginPassword);

  // ── Password strength validation ──────────────────────────────────────────
  const [passwordErrors, setPasswordErrors] = useState([]);
  const [confirmError, setConfirmError] = useState('');

  const PASSWORD_RULES = [
    { id: 'len',     test: (p) => p.length >= 8,            label: 'At least 8 characters' },
    { id: 'upper',   test: (p) => /[A-Z]/.test(p),          label: 'One uppercase letter (A-Z)' },
    { id: 'lower',   test: (p) => /[a-z]/.test(p),          label: 'One lowercase letter (a-z)' },
    { id: 'number',  test: (p) => /[0-9]/.test(p),          label: 'One number (0-9)' },
    { id: 'special', test: (p) => /[^A-Za-z0-9]/.test(p),   label: 'One special character (!@#$…)' },
  ];

  const getStrength = (p) => PASSWORD_RULES.filter((r) => r.test(p)).length;

  const STRENGTH_LABELS = ['', 'Very Weak', 'Weak', 'Fair', 'Strong', 'Very Strong'];
  const STRENGTH_COLORS = ['', 'bg-red-500', 'bg-orange-400', 'bg-yellow-400', 'bg-lime-500', 'bg-green-500'];

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (name === 'password') {
      const failed = PASSWORD_RULES.filter((r) => !r.test(value)).map((r) => r.label);
      setPasswordErrors(failed);
      // re-check confirm match live
      if (formData.confirmPassword) {
        setConfirmError(formData.confirmPassword !== value ? 'Passwords do not match' : '');
      }
    }
    if (name === 'confirmPassword') {
      setConfirmError(value !== formData.password ? 'Passwords do not match' : '');
    }
  };

  // Form validation function
  const validateForm = () => {
    if (!isSignIn) {
      // Sign up validation
      if (!formData.companyName.trim()) {
        alert("Company Name is required!");
        return false;
      }
      if (!formData.Name.trim()) {
        alert("Name is required!");
        return false;
      }
      if (!formData.mobileNo) {
        alert("Mobile Number is required!");
        return false;
      }
      if (!formData.Email.trim()) {
        alert("Email is required!");
        return false;
      }
      if (!formData.password) {
        alert("Password is required!");
        return false;
      }
      // Password strength check
      const failed = PASSWORD_RULES.filter((r) => !r.test(formData.password));
      if (failed.length > 0) {
        alert(`Password must include:\n• ${failed.map((r) => r.label).join('\n• ')}`);
        return false;
      }
      if (!formData.confirmPassword) {
        alert("Confirm Password is required!");
        return false;
      }
      if (formData.password !== formData.confirmPassword) {
        alert("Passwords don't match!");
        return false;
      }
    } else {
      // Sign in validation
      if (!formData.email.trim()) {
        alert("Email is required!");
        return false;
      }
      if (!formData.loginPassword) {
        alert("Password is required!");
        return false;
      }
    }
    return true;
  };

  // Function to send verification email (UPDATED API URL)
  const sendVerificationEmail = async (email, userData) => {
    try {
      const response = await fetch('http://localhost:5000/api/auth/send-verification-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          companyName: userData.companyName,
          Name: userData.Name, // keep backend field name
          mobileNo: userData.mobileNo,
        }),
      });

      if (!response.ok) {
        let backendError = null;
        try {
          backendError = await response.json();
        } catch (e) {
          void e;
        }

        // backendError.error contains structured nodemailer/SMTP details
        const errorDetails = backendError?.error;
        const smtpMessage = errorDetails?.response?.message || errorDetails?.message;

        const message =
          backendError?.message ||
          errorDetails?.code ||
          smtpMessage ||
          backendError?.error ||
          'Failed to send verification email';

        const err = new Error(message);
        err.backend = backendError;

        // Print full backend payload for debugging
        console.error('Backend verification email error payload:', backendError);

        throw err;
      }

      return await response.json();
    } catch (error) {
      // fetch/network errors will be thrown here
      console.error('Error sending verification email (frontend):', error);
      throw error;
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate form
    if (!validateForm()) {
      return;
    }

    setIsLoading(true);

    try {
      if (!isSignIn) {
        // Sign up process
        console.log("Sending verification email to:", formData.Email);
        
        // Send verification email in real-time
        await sendVerificationEmail(formData.Email, {
          companyName: formData.companyName,
          Name: formData.Name,
          mobileNo: formData.mobileNo,
        });
        
        setShowVerificationMessage(true);
      } else {
        // Login process
        console.log("Login attempt:", formData.email, formData.loginPassword);
        
        // CHANGED: Updated to use your backend URL
        const response = await fetch('http://localhost:5000/api/auth/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: formData.email,
            password: formData.loginPassword,
          }),
        });

        if (!response.ok) {
          throw new Error('Login failed');
        }

        const result = await response.json();
        console.log('Login successful:', result);

        if (result?.token) {
          localStorage.setItem('authToken', result.token);
          // Store user info for Settings page
          if (result.user) {
            localStorage.setItem('userInfo', JSON.stringify(result.user));
          }
          navigate('/dashboard');
        }

        // Handle successful login (redirect, etc.)


      }
    } catch (e) {
      console.error('Error:', e);

      // If backend returned structured error details, show them.
      const backend = e?.backend;
      const errorDetails = backend?.error;

      const extra = errorDetails
        ? [
            errorDetails?.code ? `Code: ${errorDetails.code}` : null,
            errorDetails?.response?.message ? `SMTP: ${errorDetails.response.message}` : null,
            errorDetails?.message && !errorDetails?.response?.message ? `Details: ${errorDetails.message}` : null,
          ]
            .filter(Boolean)
            .join('\n')
        : '';

      const friendlyMessage = e?.message || 'An error occurred. Please try again.';
      alert(extra ? `${friendlyMessage}\n\n${extra}` : friendlyMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const resendVerificationEmail = async () => {
    try {
      setIsLoading(true);
      const response = await fetch('http://localhost:5000/api/auth/resend-verification', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: formData.Email,
        }),
      });

      if (!response.ok) {
        let backendError = null;
        try {
          backendError = await response.json();
        } catch (e) {
          void e;
        }

        const message = backendError?.message || backendError?.error || 'Failed to resend verification email';
        throw new Error(message);
      }
      alert("Verification email resent successfully!");
    } catch (e) {
      alert(e?.message || "Failed to resend verification email. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  if (showVerificationMessage) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
        <div className="w-full max-w-md bg-white rounded-xl shadow-lg p-8 text-center">
          <div className="mb-6">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg
                className="w-8 h-8 text-green-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                ></path>
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">
              Verification Email Sent!
            </h2>
            <p className="text-gray-600 mb-4">
              We've sent a verification email to:
            </p>
            <p className="font-semibold text-orange-500 mb-6">
              {formData.Email}
            </p>
          </div>

          <div className="bg-blue-50 border-l-4 border-blue-400 p-4 mb-6">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg
                  className="h-5 w-5 text-blue-400"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path
                    fillRule="evenodd"
                    d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-sm text-blue-700">
                  <strong>Next Steps:</strong>
                  <br />
                  1. Check your email inbox (including spam/junk folder)
                  <br />
                  2. Click the verification link in the email
                  <br />
                  3. Complete your registration process
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <button
              onClick={resendVerificationEmail}
              disabled={isLoading}
              className="w-full bg-orange-500 text-white py-2 px-4 rounded-lg hover:bg-orange-600 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? "Sending..." : "Resend Verification Email"}
            </button>

            <button
              onClick={() => {
                setShowVerificationMessage(false);
                setIsSignIn(true);
                setFormData({
                  companyName: "",
                  Name: "",
                  mobileNo: "",
                  Email: "",
                  password: "",
                  confirmPassword: "",
                  email: "",
                  loginPassword: "",
                });
              }}
              className="w-full bg-gray-200 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-300 transition"
            >
              Back to Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
      <div className="flex flex-col md:flex-row w-full max-w-4xl rounded-xl shadow-lg overflow-hidden">
        <div className="w-full md:w-1/2 bg-white flex flex-col items-center justify-center p-8">
          <img
            src={logo}
            alt="Kgamify Logo"
            className="w-24 h-24 md:w-28 md:h-28 mb-4"
          />
          <h2 className="text-2xl md:text-4xl font-semibold text-center text-gray-800">
            Welcome to <span className="text-orange-500">kGamify</span>
          </h2>
        </div>

        <div className="w-full md:w-1/2 bg-orange-400 p-6 md:p-8">
          <h2 className="text-xl md:text-2xl font-bold mb-6 text-center text-white">
            {isSignIn ? "Login to your account" : "Create a new account"}
          </h2>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {!isSignIn ? (
              // Sign Up Form
              <>
                <input
                  type="text"
                  name="companyName"
                  placeholder="Company Name *"
                  value={formData.companyName}
                  onChange={handleInputChange}
                  className="border text-gray-800 border-gray-300 bg-amber-50 p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
                <input
                  type="text"
                  name="Name"
                  placeholder="Name *"
                  value={formData.Name}
                  onChange={handleInputChange}
                  className="border text-gray-800 border-gray-300 bg-amber-50 p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
                
                <PhoneInput
                  country={"in"}
                  value={formData.mobileNo}
                  onChange={handlePhoneChange}
                  placeholder="Mobile Number *"
                  inputClass="phone-input-field"
                  containerClass="phone-input-container"
                  buttonClass="phone-input-button"
                  dropdownClass="phone-dropdown"
                  inputProps={{
                    name: "mobileNo",
                    required: true,
                  }}
                  countryCodeEditable={false}
                  enableSearch={true}
                  searchClass="phone-search"
                />

                <input
                  type="email"
                  name="Email"
                  placeholder="Email *"
                  value={formData.Email}
                  onChange={handleInputChange}
                  className="border text-gray-800 border-gray-300 bg-amber-50 p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
                
                {/* Password field with visibility toggle */}
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    placeholder="Password *"
                    value={formData.password}
                    onChange={handlePasswordChange}
                    className="border text-gray-800 border-gray-300 bg-amber-50 p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 w-full pr-12"
                    required
                  />
                  <button
                    type="button"
                    onClick={togglePasswordVisibility}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                  >
                    {showPassword ? (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path>
                      </svg>
                    ) : (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L3 3m6.878 6.878L21 21"></path>
                      </svg>
                    )}
                  </button>
                </div>

                {/* Password strength bar + rule checklist */}
                {formData.password.length > 0 && (() => {
                  const strength = getStrength(formData.password);
                  return (
                    <div className="mt-1 mb-1">
                      {/* Strength bar */}
                      <div className="flex gap-1 mb-1">
                        {[1,2,3,4,5].map((i) => (
                          <div
                            key={i}
                            className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${
                              i <= strength ? STRENGTH_COLORS[strength] : 'bg-white/40'
                            }`}
                          />
                        ))}
                      </div>
                      <p className={`text-xs font-semibold mb-1 ${
                        strength <= 2 ? 'text-red-200' : strength === 3 ? 'text-yellow-200' : 'text-green-200'
                      }`}>
                        {STRENGTH_LABELS[strength]}
                      </p>
                      {/* Rule checklist */}
                      <ul className="space-y-0.5">
                        {PASSWORD_RULES.map((rule) => {
                          const ok = rule.test(formData.password);
                          return (
                            <li key={rule.id} className={`text-xs flex items-center gap-1 ${ok ? 'text-green-200' : 'text-red-200'}`}>
                              <span>{ok ? '✓' : '✗'}</span>
                              {rule.label}
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  );
                })()}
                
                {/* Confirm Password field with visibility toggle */}
                <div className="relative">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    name="confirmPassword"
                    placeholder="Confirm Password *"
                    value={formData.confirmPassword}
                    onChange={handlePasswordChange}
                    className={`border text-gray-800 border-gray-300 bg-amber-50 p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 w-full pr-12 ${
                      confirmError ? 'border-red-400' : ''
                    }`}
                    required
                  />
                  <button
                    type="button"
                    onClick={toggleConfirmPasswordVisibility}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                  >
                    {showConfirmPassword ? (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path>
                      </svg>
                    ) : (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L3 3m6.878 6.878L21 21"></path>
                      </svg>
                    )}
                  </button>
                </div>
                {confirmError && (
                  <p className="text-red-200 text-xs -mt-1">{confirmError}</p>
                )}
              </>
            ) : (
              // Sign In Form
              <>
                <input
                  type="email"
                  name="email"
                  placeholder="Email *"
                  value={formData.email}
                  onChange={handleInputChange}
                  className="border text-gray-800 border-gray-300 bg-amber-50 p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
                
                {/* Login Password field with visibility toggle */}
                <div className="relative">
                  <input
                    type={showLoginPassword ? "text" : "password"}
                    name="loginPassword"
                    placeholder="Password *"
                    value={formData.loginPassword}
                    onChange={handleInputChange}
                    className="border text-gray-800 border-gray-300 bg-amber-50 p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 w-full pr-12"
                    required
                  />
                  <button
                    type="button"
                    onClick={toggleLoginPasswordVisibility}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                  >
                    {showLoginPassword ? (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path>
                      </svg>
                    ) : (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L3 3m6.878 6.878L21 21"></path>
                      </svg>
                    )}
                  </button>
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="bg-blue-600 text-white p-3 rounded-lg hover:bg-blue-700 transition font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? "Processing..." : (isSignIn ? "Login" : "Sign Up")}
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-white">
            {isSignIn ? "Don't have an account?" : "Already have an account?"}{" "}
            <button
              className="font-semibold underline hover:text-yellow-200 transition"
              onClick={() => setIsSignIn(!isSignIn)}
            >
              {isSignIn ? "Sign Up" : "Login"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;