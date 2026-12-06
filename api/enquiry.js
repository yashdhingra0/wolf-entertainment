import { dispatchEnquiryEmail } from '../lib/enquiryMailer.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  try {
    let payload = req.body;
    if (typeof payload === 'string') {
      payload = JSON.parse(payload || '{}');
    }

    const result = await dispatchEnquiryEmail(payload, process.env);
    if (!result.emailed) {
      return res.status(503).json({
        ok: false,
        error: 'Email service is not configured yet (missing RESEND_API_KEY).',
      });
    }

    return res.status(200).json(result);
  } catch (err) {
    const status = err?.statusCode || 500;
    return res.status(status).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to send enquiry',
    });
  }
}
