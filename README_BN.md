# Naim AI Media Finder — Pixabay MCP

এটি একটি ছোট MCP সার্ভার। ChatGPT-তে যোগ করার উপযোগী `/mcp` endpoint দেয় এবং Pixabay থেকে ছবি ও ভিডিও সার্চ করে।

## নিরাপত্তা — প্রথমে করুন
আপনি আগের চ্যাটে API key প্রকাশ করেছেন। Pixabay dashboard থেকে পুরোনো key revoke/rotate করে **নতুন key** তৈরি করুন। নতুন key কখনো ChatGPT-তে, GitHub-এ বা প্রকাশ্য চ্যাটে দেবেন না। নতুন key শুধু হোস্টিং সার্ভিসের Environment Variables-এ রাখুন।

## কী কী টুল আছে
- `search_pixabay_images`: ছবি সার্চ
- `search_pixabay_videos`: ভিডিও সার্চ
- `GET /health`: সার্ভার সচল কি না পরীক্ষা
- MCP endpoint: `/mcp`

## Render-এ ডেপ্লয় (উদাহরণ)
1. ZIP extract করে GitHub repository-তে ফাইলগুলো আপলোড করুন। `.env` বা API key আপলোড করবেন না।
2. Render-এ New > Web Service > আপনার GitHub repository নির্বাচন করুন।
3. Runtime হিসেবে Docker নির্বাচন করুন (Dockerfile দেওয়া আছে)।
4. Environment Variables যোগ করুন:
   - `PIXABAY_API_KEY` = Pixabay থেকে নতুন key
   - `MCP_ACCESS_TOKEN` = দীর্ঘ, অনুমান করা কঠিন random token
5. Deploy করুন। Render একটি HTTPS URL দেবে।
6. `https://YOUR-SERVICE.onrender.com/health` খুলে `{"ok":true,...}` দেখুন।
7. MCP URL হবে `https://YOUR-SERVICE.onrender.com/mcp`।

## ChatGPT-তে সংযোগ
ChatGPT-এর ওয়েব সংস্করণে Plugins / Apps অংশে custom MCP server যোগ করার অপশন থাকলে:
1. Add custom MCP server নির্বাচন করুন।
2. Name: `Naim AI Media Finder`
3. Server URL: `https://YOUR-SERVICE.onrender.com/mcp`
4. Authentication-এ Bearer token নির্বাচন করে `MCP_ACCESS_TOKEN`-এর একই মান দিন।
5. নিরাপত্তা সতর্কতা পড়ে অনুমোদন দিন, তারপর tools পরীক্ষা করুন।

**গুরুত্বপূর্ণ:** OpenAI-এর বর্তমান Help Center অনুযায়ী custom MCP server connection ChatGPT Business এবং Enterprise/Edu-তে সমর্থিত। আপনার অ্যাকাউন্টে অপশনটি না থাকলে Free প্ল্যানে এই সার্ভার তৈরি করলেও ChatGPT-তে সংযোগ করা যাবে না। তখন Plus/Pro/Business-এর আপনার অ্যাকাউন্টে প্রদর্শিত MCP সুবিধা যাচাই করতে হবে। সংযোগটি ChatGPT Web-এ করতে হয়; Android অ্যাপ থেকে প্রথমবার সেটআপ করা যায় না।

## পরীক্ষা করার উদাহরণ
- “Search Pixabay videos for rural Bangladesh village road, return 10 results.”
- “Find horizontal farming photos.”
- “Find 1080p river footage.”

## লাইসেন্স ও সীমাবদ্ধতা
- Pixabay API ডিফল্টে ৬০ সেকেন্ডে ১০০টি request অনুমোদন করে; response cache করার নিয়ম ও API terms মানুন।
- API search result-এ Pixabay attribution দেখান।
- Pixabay Content License এবং asset-এ থাকা মানুষ, logo, trademark, property-এর আলাদা অধিকার যাচাই করুন।
- API URL/ফাইল লিংক পাওয়া মানেই সব ধরনের ব্যবহার বা পুনর্বিতরণ অনুমোদিত নয়।
- এই starter search ও preview link দেয়; আপনার ডিভাইসে স্বয়ংক্রিয়ভাবে ফাইল সংরক্ষণ করে না। ফলাফলের page/download link ব্যবহার করে বেছে নিয়ে ডাউনলোড করুন।

## Local test
Node.js 20+ প্রয়োজন:
```bash
npm install
cp .env.example .env
# .env-এ নতুন Pixabay key এবং MCP token বসান
npm start
```
