import axios from 'axios';

let cachedAccessToken = null;
let accessTokenExpiresAt = 0;

const sandboxClient = axios.create({
  baseURL: 'https://api.sandbox.co.in',
  timeout: 5000,
});

const isDevMockEnabled = () =>
  process.env.NODE_ENV !== 'production' && process.env.MOCK_AADHAAR === 'true';
const mockOtp = process.env.MOCK_OTP || '123456';

const authenticateSandbox = async () => {
  if (cachedAccessToken && Date.now() < accessTokenExpiresAt) {
    return cachedAccessToken;
  }

  const apiKey = process.env.SANDBOX_API_KEY;
  const apiSecret = process.env.SANDBOX_API_SECRET;

  if (!apiKey || !apiSecret) {
    throw new Error('Sandbox Aadhaar credentials are required');
  }

  try {
    const response = await sandboxClient.post('/authenticate', {
      _username: apiKey,
      _password: apiSecret,
    });

    cachedAccessToken = response.data?.access_token;
    accessTokenExpiresAt = Date.now() + 55 * 60 * 1000;

    if (!cachedAccessToken) {
      throw new Error('Sandbox authentication failed');
    }

    return cachedAccessToken;
  } catch {
    throw new Error('Verification unavailable');
  }
};

const getHeaders = async () => {
  const accessToken = await authenticateSandbox();

  return {
    Authorization: `Bearer ${accessToken}`,
    'x-api-key': process.env.SANDBOX_API_KEY,
    'Content-Type': 'application/json',
  };
};

const generateOTP = async (aadhaarNumber) => {
  if (isDevMockEnabled()) {
    return { referenceId: 9999999 };
  }

  try {
    const response = await sandboxClient.post(
      '/kyc/aadhaar/okyc/otp',
      {
        '@entity': 'in.co.sandbox.kyc.aadhaar.okyc.otp.request',
        aadhaar_number: aadhaarNumber,
        consent: 'Y',
        reason: 'Voter eligibility verification',
      },
      {
        headers: await getHeaders(),
      }
    );

    return {
      referenceId: response.data?.data?.reference_id,
    };
  } catch {
    throw new Error('Verification unavailable');
  }
};

const verifyOTP = async (referenceId, otp) => {
  if (isDevMockEnabled()) {
    return {
      verified: otp === mockOtp,
      data: {
        name: 'Mock Citizen',
        dob: '1990-01-01',
        gender: 'X',
        address: 'Sandbox Address',
      },
    };
  }

  try {
    const response = await sandboxClient.post(
      '/kyc/aadhaar/okyc/otp/verify',
      {
        '@entity': 'in.co.sandbox.kyc.aadhaar.okyc.otp.verify.request',
        reference_id: Number(referenceId),
        otp,
      },
      {
        headers: await getHeaders(),
      }
    );

    return {
      verified: response.data?.code === 200,
      data: response.data?.data || null,
    };
  } catch {
    throw new Error('Verification unavailable');
  }
};

export { authenticateSandbox, generateOTP, verifyOTP };
