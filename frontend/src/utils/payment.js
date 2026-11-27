import api from '../api/axios';
import { SALON_NAME } from '../config';

// Loads the Razorpay checkout script (only once)
function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

// Pays for an appointment.
// Steps:
//   1. Ask OUR backend to create a Razorpay order
//   2. Open the Razorpay popup
//   3. After payment, send the result to OUR backend, which checks the signature
//
// Returns 'paid' when the backend verified the payment, or 'cancelled' if
// the customer closed the popup. Throws an error if something fails.
export async function payForAppointment(appointmentId, user) {
  const scriptLoaded = await loadRazorpayScript();

  if (!scriptLoaded) {
    throw new Error('Could not load Razorpay. Please check your internet connection.');
  }

  const orderResponse = await api.post('/payments/create-order', { appointmentId: appointmentId });
  const order = orderResponse.data;

  return new Promise((resolve, reject) => {
    let paymentDone = false;

    const options = {
      key: order.keyId,
      amount: order.amount,
      currency: order.currency,
      name: SALON_NAME,
      description: 'Appointment #' + appointmentId,
      order_id: order.orderId,
      prefill: {
        name: user.name,
        email: user.email,
      },
      theme: { color: '#4a2545' },

      // Called by Razorpay after a successful payment
      handler: async function (response) {
        paymentDone = true;

        try {
          await api.post('/payments/verify', {
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
          });

          resolve('paid');
        } catch (error) {
          reject(error);
        }
      },

      // Called when the customer closes the popup
      modal: {
        ondismiss: function () {
          if (!paymentDone) {
            resolve('cancelled');
          }
        },
      },
    };

    const razorpayWindow = new window.Razorpay(options);
    razorpayWindow.open();
  });
}
