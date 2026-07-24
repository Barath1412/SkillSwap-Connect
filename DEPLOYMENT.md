# Deployment Guide - SkillSwap Connect

This guide will help you deploy SkillSwap Connect to production environments.

## 🚀 Quick Deployment Options

### Option 1: Vercel + MongoDB Atlas (Recommended)

#### Frontend (Vercel)
1. **Push to GitHub**
   ```bash
   git add .
   git commit -m "Initial commit"
   git push origin main
   ```

2. **Deploy to Vercel**
   - Go to [vercel.com](https://vercel.com)
   - Connect your GitHub account
   - Import your repository
   - Set build settings:
     - Build Command: `npm run build`
     - Output Directory: `dist`
     - Install Command: `npm install`

3. **Environment Variables**
   Add these in Vercel dashboard:
   ```
   VITE_API_BASE=https://your-backend-url.vercel.app
   ```

#### Backend (Vercel)
1. **Create `vercel.json`** in backend folder:
   ```json
   {
     "version": 2,
     "builds": [
       {
         "src": "src/server.js",
         "use": "@vercel/node"
       }
     ],
     "routes": [
       {
         "src": "/(.*)",
         "dest": "src/server.js"
       }
     ]
   }
   ```

2. **Deploy Backend**
   - Create separate Vercel project for backend
   - Set environment variables:
   ```
   MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/skillswap
   JWT_SECRET=your_production_jwt_secret
   STRIPE_SECRET_KEY=sk_live_your_live_stripe_key
   STRIPE_WEBHOOK_SECRET=whsec_your_production_webhook_secret
   CLIENT_URL=https://your-frontend-url.vercel.app
   PORT=5000
   ```

### Option 2: Heroku

#### Backend (Heroku)
1. **Install Heroku CLI**
   ```bash
   # Download from https://devcenter.heroku.com/articles/heroku-cli
   ```

2. **Create Heroku App**
   ```bash
   cd backend
   heroku create skillswap-backend
   ```

3. **Configure Environment Variables**
   ```bash
   heroku config:set MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/skillswap
   heroku config:set JWT_SECRET=your_production_jwt_secret
   heroku config:set STRIPE_SECRET_KEY=sk_live_your_live_stripe_key
   heroku config:set CLIENT_URL=https://your-frontend-url.vercel.app
   ```

4. **Deploy**
   ```bash
   git subtree push --prefix backend heroku main
   ```

#### Frontend (Netlify)
1. **Build Frontend**
   ```bash
   cd frontend
   npm run build
   ```

2. **Deploy to Netlify**
   - Go to [netlify.com](https://netlify.com)
   - Drag and drop the `dist` folder
   - Set environment variables:
   ```
   VITE_API_BASE=https://skillswap-backend.herokuapp.com
   ```

### Option 3: AWS

#### Backend (AWS Elastic Beanstalk)
1. **Install EB CLI**
   ```bash
   pip install awsebcli
   ```

2. **Initialize Elastic Beanstalk**
   ```bash
   cd backend
   eb init
   eb create production
   ```

3. **Configure Environment**
   ```bash
   eb setenv MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/skillswap
   eb setenv JWT_SECRET=your_production_jwt_secret
   eb setenv STRIPE_SECRET_KEY=sk_live_your_live_stripe_key
   eb setenv CLIENT_URL=https://your-frontend-url.s3-website-us-east-1.amazonaws.com
   ```

4. **Deploy**
   ```bash
   eb deploy
   ```

#### Frontend (AWS S3 + CloudFront)
1. **Build and Upload**
   ```bash
   cd frontend
   npm run build
   aws s3 sync dist/ s3://your-bucket-name --delete
   ```

2. **Configure CloudFront**
   - Create CloudFront distribution
   - Set S3 bucket as origin
   - Configure custom error pages for SPA routing

## 🗄️ Database Setup

### MongoDB Atlas (Recommended)
1. **Create Account**
   - Go to [mongodb.com/atlas](https://mongodb.com/atlas)
   - Create free account

2. **Create Cluster**
   - Choose M0 (Free) tier
   - Select region closest to your users
   - Create cluster

3. **Configure Database**
   ```bash
   # Get connection string
   mongodb+srv://username:password@cluster.mongodb.net/skillswap
   ```

4. **Set Up Collections**
   - Database will auto-create collections when first data is inserted
   - Or run seed script: `npm run seed`

### Self-Hosted MongoDB
1. **Install MongoDB**
   ```bash
   # Ubuntu/Debian
   sudo apt-get install mongodb
   
   # macOS
   brew install mongodb-community
   
   # Windows
   # Download from https://www.mongodb.com/try/download/community
   ```

2. **Configure MongoDB**
   ```bash
   # Start MongoDB
   sudo systemctl start mongod
   
   # Enable auto-start
   sudo systemctl enable mongod
   ```

3. **Create Database**
   ```bash
   mongo
   use skillswap
   ```

## 💳 Stripe Setup

### Test Mode
1. **Get Test Keys**
   - Go to [stripe.com](https://stripe.com)
   - Get test API keys from dashboard

2. **Configure Webhooks**
   ```
   Endpoint URL: https://your-backend-url.com/api/payments/webhook
   Events: payment_intent.succeeded, payment_intent.payment_failed
   ```

### Production Mode
1. **Activate Account**
   - Complete business verification
   - Add bank account details

2. **Get Live Keys**
   - Switch to live mode
   - Get live API keys

3. **Configure Webhooks**
   - Update webhook endpoint to production URL
   - Test webhook delivery

## 🔧 Environment Variables

### Backend (.env)
```env
# Database
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/skillswap

# Authentication
JWT_SECRET=your_super_secure_jwt_secret_key_minimum_32_characters

# Stripe
STRIPE_SECRET_KEY=sk_live_your_live_stripe_secret_key
STRIPE_WEBHOOK_SECRET=whsec_your_production_webhook_secret

# CORS
CLIENT_URL=https://your-frontend-domain.com

# Server
PORT=5000
NODE_ENV=production
```

### Frontend (.env)
```env
# API Base URL
VITE_API_BASE=https://your-backend-domain.com

# Stripe (for frontend Stripe Elements)
VITE_STRIPE_PUBLISHABLE_KEY=pk_live_your_live_stripe_publishable_key
```

## 🔐 Security Checklist

### Backend Security
- [ ] Use HTTPS in production
- [ ] Set secure JWT secret (32+ characters)
- [ ] Enable CORS for specific domains only
- [ ] Use rate limiting
- [ ] Validate all inputs
- [ ] Use helmet.js for security headers
- [ ] Keep dependencies updated

### Frontend Security
- [ ] Use HTTPS
- [ ] Validate forms client-side
- [ ] Store tokens securely
- [ ] Implement proper error handling
- [ ] Use Content Security Policy

### Database Security
- [ ] Use MongoDB Atlas with IP whitelist
- [ ] Enable authentication
- [ ] Use strong passwords
- [ ] Enable backup
- [ ] Monitor access logs

## 📊 Monitoring & Analytics

### Backend Monitoring
1. **Add Logging**
   ```javascript
   // Add to server.js
   const winston = require('winston');
   
   const logger = winston.createLogger({
     level: 'info',
     format: winston.format.json(),
     transports: [
       new winston.transports.File({ filename: 'error.log', level: 'error' }),
       new winston.transports.File({ filename: 'combined.log' })
     ]
   });
   ```

2. **Health Check Endpoint**
   ```javascript
   app.get('/health', (req, res) => {
     res.json({ status: 'ok', timestamp: new Date().toISOString() });
   });
   ```

### Frontend Analytics
1. **Google Analytics**
   ```html
   <!-- Add to index.html -->
   <script async src="https://www.googletagmanager.com/gtag/js?id=GA_TRACKING_ID"></script>
   <script>
     window.dataLayer = window.dataLayer || [];
     function gtag(){dataLayer.push(arguments);}
     gtag('js', new Date());
     gtag('config', 'GA_TRACKING_ID');
   </script>
   ```

## 🚀 Performance Optimization

### Backend Optimization
1. **Enable Compression**
   ```javascript
   const compression = require('compression');
   app.use(compression());
   ```

2. **Add Caching**
   ```javascript
   const redis = require('redis');
   const client = redis.createClient();
   
   // Cache frequently accessed data
   app.get('/api/listings', async (req, res) => {
     const cacheKey = `listings:${JSON.stringify(req.query)}`;
     const cached = await client.get(cacheKey);
     
     if (cached) {
       return res.json(JSON.parse(cached));
     }
     
     // Fetch from database and cache
     const listings = await Listing.find(req.query);
     await client.setex(cacheKey, 300, JSON.stringify(listings)); // 5 min cache
     res.json(listings);
   });
   ```

### Frontend Optimization
1. **Enable Gzip Compression**
   - Configure in server/nginx
   - Or use Vercel/Netlify automatic compression

2. **Optimize Images**
   ```bash
   # Use tools like ImageOptim or TinyPNG
   npm install -g imagemin-cli
   imagemin src/images/* --out-dir=dist/images --plugin=pngquant
   ```

3. **Code Splitting**
   ```javascript
   // Already implemented with React.lazy
   const Profile = React.lazy(() => import('./pages/Profile'));
   ```

## 🔄 CI/CD Pipeline

### GitHub Actions
Create `.github/workflows/deploy.yml`:
```yaml
name: Deploy to Production

on:
  push:
    branches: [ main ]

jobs:
  deploy-backend:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - name: Deploy to Heroku
        uses: akhileshns/heroku-deploy@v3.12.12
        with:
          heroku_api_key: ${{secrets.HEROKU_API_KEY}}
          heroku_app_name: "skillswap-backend"
          heroku_email: "your-email@example.com"
          appdir: "backend"

  deploy-frontend:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - name: Deploy to Vercel
        uses: amondnet/vercel-action@v20
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.ORG_ID }}
          vercel-project-id: ${{ secrets.PROJECT_ID }}
          working-directory: ./frontend
```

## 🆘 Troubleshooting

### Common Issues

#### CORS Errors
```javascript
// Ensure CORS is properly configured
app.use(cors({
  origin: process.env.CLIENT_URL,
  credentials: true
}));
```

#### MongoDB Connection Issues
```javascript
// Add connection error handling
mongoose.connection.on('error', (err) => {
  console.error('MongoDB connection error:', err);
});

mongoose.connection.on('disconnected', () => {
  console.log('MongoDB disconnected');
});
```

#### Stripe Webhook Issues
```javascript
// Verify webhook signature
const sig = req.headers['stripe-signature'];
try {
  event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
} catch (err) {
  console.log(`Webhook signature verification failed.`, err.message);
  return res.status(400).send(`Webhook Error: ${err.message}`);
}
```

### Performance Issues
1. **Database Queries**
   - Add indexes for frequently queried fields
   - Use pagination for large datasets
   - Implement query optimization

2. **Frontend Loading**
   - Implement lazy loading
   - Use CDN for static assets
   - Optimize bundle size

## 📞 Support

For deployment issues:
1. Check logs in your hosting platform
2. Verify environment variables
3. Test API endpoints with Postman
4. Check database connectivity
5. Verify Stripe webhook configuration

---

**Happy Deploying! 🚀**
