require('dotenv').config();

const express = require('express');
const axios = require('axios');
const crypto = require('crypto');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const WOMPI_API = 'https://api.wompi.co/v1';

/* Ruta de prueba */
app.get('/', (req, res) => {
  res.send('Backend WOMPI activo');
});

app.post('/create-payment', async (req, res) => {
  try {
    const { amount, reference, email } = req.body;

    if (!amount || !reference || !email) {
      return res.status(400).json({ error: 'Datos incompletos' });
    }

    const integrityString = `${reference}${amount}COP${process.env.WOMPI_PRIVATE_KEY}`;
    const integritySignature = crypto
      .createHash('sha256')
      .update(integrityString)
      .digest('hex');

    const acceptance = await axios.get(
      `${WOMPI_API}/merchants/${process.env.WOMPI_MERCHANT_ID}`
    );

    const acceptanceToken =
      acceptance.data.data.presigned_acceptance.acceptance_token;

    const payment = await axios.post(
      `${WOMPI_API}/transactions`,
      {
        amount_in_cents: amount,
        currency: 'COP',
        customer_email: email,
        reference,
        payment_method: { type: 'PSE' },
        acceptance_token: acceptanceToken,
        integrity_signature: integritySignature
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.WOMPI_PRIVATE_KEY}`
        }
      }
    );

    res.json({
      checkout_url: payment.data.data.redirect_url
    });

  } catch (error) {
    console.error(error.response?.data || error.message);
    res.status(500).json({ error: 'Error creando el pago' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log('Servidor corriendo en puerto', PORT);
});
