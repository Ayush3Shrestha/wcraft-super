require('dns').setServers(['8.8.8.8', '1.1.1.1']);
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const app = express();
const connectDB = require("./src/Config/db");
const { runStartupPriceUpdate } = require("./src/Services/cron");
const { corsOptions, csrfProtection } = require("./src/Middleware/securityMiddleware");

// Import routes
const silverPrice = require("./src/Routes/silverPriceRoute");
const goldPrice = require("./src/Routes/goldPriceRoute");
const product = require("./src/Routes/productRoute");
const category = require("./src/Routes/categoryRoute");
const order = require("./src/Routes/orderRoute");
const admin = require("./src/Routes/adminRoute");
const cart = require("./src/Routes/cartRoute");
const currency = require("./src/Routes/currencyRoute");
const blog = require("./src/Routes/blogRoute");
const sitemap = require("./src/Routes/sitemapRoute");
const customer = require("./src/Routes/customerRoute");
const testimonial = require("./src/Routes/testimonialRoute");
const announcement = require("./src/Routes/announcementRoute");
const review = require("./src/Routes/reviewRoute");
const siteImage = require("./src/Routes/siteImageRoute");
const whatsapp = require("./src/Routes/whatsappRoute");
const { ensureDefaultAnnouncements } = require("./src/Controller/announcementController");

// Connect to database, then refresh silver/gold prices so a restart never
// leaves stale rates waiting for the next scheduled run
connectDB().then(() => {
  ensureDefaultAnnouncements().catch((err) => console.error("Default announcements failed:", err.message));
  return runStartupPriceUpdate();
});

// Middleware
app.disable("x-powered-by");
// Behind a reverse proxy (nginx in production), set TRUST_PROXY to the number
// of proxies in front of the app so req.ip is the visitor's address and the
// per-IP rate limits work. Leave it unset when the app is reached directly.
if (process.env.TRUST_PROXY) {
  const hops = Number(process.env.TRUST_PROXY);
  app.set("trust proxy", Number.isInteger(hops) ? hops : process.env.TRUST_PROXY);
}
// Only the shop's own sites may call the API from a browser (CORS_ORIGINS /
// SITE_URL; any localhost port in development)
app.use(cors(corsOptions));
// Write requests need the shop's custom header and an allowed origin
app.use(csrfProtection);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files
app.use("/uploads", express.static(require("./src/Middleware/uploadMiddleware").UPLOAD_DIR));

// API Routes
app.use("/api", product);
app.use("/api", category);
app.use("/api", goldPrice);
app.use("/api", silverPrice);
app.use("/api", order);
app.use("/api", admin);
app.use("/api", cart);
app.use("/api", currency);
app.use("/api", blog);
app.use("/api", customer);
app.use("/api", testimonial);
app.use("/api", announcement);
app.use("/api", review);
app.use("/api", siteImage);
app.use("/api", whatsapp);

// Sitemap for search engines, at /sitemap.xml and /api/sitemap.xml
app.use(sitemap);
app.use("/api", sitemap);

// Health check endpoint
app.get("/health", (req, res) => {
  res.status(200).json({ 
    status: "OK", 
    message: "Welcome Craft Center API is running",
    timestamp: new Date().toISOString() 
  });
});

// Root endpoint
app.get("/", (req, res) => {
  res.json({ message: "Welcome to Welcome Craft Center API" });
});

const port = process.env.PORT || process.env.port || 8081;

const server = app.listen(port, () => {
  console.log(`Server started on port ${port}`);
  // Log whether order emails are set up correctly
  require("./src/Services/emailService").verifyEmailSetup();
  // WhatsApp order alerts to the shop (does nothing unless enabled in .env)
  require("./src/Services/whatsappBot").startWhatsAppBot();
});

server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(`Port ${port} is already in use.`);
    process.exit(1);
  } else {
    throw err;
  }
});
