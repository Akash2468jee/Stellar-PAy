const { Horizon } = require("@stellar/stellar-sdk");

const HORIZON_URL = "https://horizon-testnet.stellar.org";
const server = new Horizon.Server(HORIZON_URL);

async function test() {
  try {
    await server.loadAccount("undefined");
  } catch (error) {
    console.error("Message:", error.message);
    console.error("Status:", error.status);
    console.error("Response Status:", error.response?.status);
    console.error("Response Data:", error.response?.data);
  }
}

test();
