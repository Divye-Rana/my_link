import express from "express";
import axios from "axios";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json());

const EMAIL = process.env.OFFICIAL_EMAIL;
const GEMINI_KEY = process.env.GEMINI_API_KEY;
const PORT = process.env.PORT || 3000;


const isPrime = (n) => {
  if (!Number.isInteger(n) || n < 2) return false;
  for (let i = 2; i * i <= n; i++) {
    if (n % i === 0) return false;
  }
  return true;
};

const gcd = (a, b) => (b === 0 ? Math.abs(a) : gcd(b, a % b));
const lcm = (a, b) => Math.abs(a * b) / gcd(a, b);


app.get("/health", (req, res) => {
  return res.status(200).json({
    is_success: true,
    official_email: EMAIL
  });
});


app.post("/bfhl", async (req, res) => {
  try {
    if (!req.body || typeof req.body !== "object") {
      return res.status(400).json({
        is_success: false,
        message: "Invalid JSON body"
      });
    }

    const keys = Object.keys(req.body);
    if (keys.length !== 1) {
      return res.status(400).json({
        is_success: false,
        message: "Exactly one key is required"
      });
    }

    const key = keys[0];
    const value = req.body[key];
    let data;

    switch (key) {
      case "fibonacci":
        if (!Number.isInteger(value) || value < 0)
          throw new Error("Invalid fibonacci input");

        data = [];
        let a = 0, b = 1;
        for (let i = 0; i < value; i++) {
          data.push(a);
          [a, b] = [b, a + b];
        }
        break;

      case "prime":
        if (!Array.isArray(value))
          throw new Error("Invalid prime input");

        data = value.filter(
          (x) => Number.isInteger(x) && isPrime(x)
        );
        break;

      case "lcm":
        if (!Array.isArray(value) || value.length === 0)
          throw new Error("Invalid lcm input");

        data = value.reduce((acc, cur) => lcm(acc, cur));
        break;

      case "hcf":
        if (!Array.isArray(value) || value.length === 0)
          throw new Error("Invalid hcf input");

        data = value.reduce((acc, cur) => gcd(acc, cur));
        break;

      case "AI":
        if (typeof value !== "string")
          throw new Error("Invalid AI input");

        let aiResult = "Unavailable";

        try {
          const response = await axios.post(
            "https://generativelanguage.googleapis.com/v1/models/gemini-1.5-flash:generateContent",
            {
              contents: [
                {
                  role: "user",
                  parts: [{ text: value }]
                }
              ]
            },
            {
              params: { key: GEMINI_KEY },
              headers: { "Content-Type": "application/json" },
              timeout: 10000
            }
            
          );  
          
          const text =
            response?.data?.candidates?.[0]?.content?.parts?.[0]?.text;

          aiResult = text ? text.trim().split(/\s+/)[0] : "Unavailable";

        } catch (err) {
          console.error("Gemini Error:", err.response?.data || err.message);
        }

        data = aiResult;
        break;

      default:
        return res.status(400).json({
          is_success: false,
          message: "Unsupported key"
        });
    }

    return res.status(200).json({
      is_success: true,
      official_email: EMAIL,
      data
    });

  } catch (err) {
    return res.status(400).json({
      is_success: false,
      message: err.message
    });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
