import { Hono } from 'hono';
import { cors } from 'hono/cors';

type Bindings = {
	AI: Ai;
};

const app = new Hono<{ Bindings: Bindings }>();

app.use(
	'/*',
	cors({
		origin: '*', // Allow requests from your Next.js app
		allowHeaders: ['X-Custom-Header', 'Upgrade-Insecure-Requests', 'Content-Type'], //Add Content-Type to allowed headers to fix cors
		allowMethods: ['GET', 'POST', 'OPTIONS', 'PUT'],
		exposeHeaders: ['Content-Length', 'X-Kuma-Revision'],
		maxAge: 600,
		credentials: true,
	})
);

app.post('/chatToDocument', async (c) => {
	const { documentData, question } = await c.req.json();

	// Call Cloudflare's AI binding (no API key required)
	const aiResponse = await c.env.AI.run('@cf/meta/llama-2-7b-chat-int8', {
		messages: [
			{
				role: 'system',
				content:
					'You are an intelligent assistant helping the user to understand and interact with a document. The following JSON represents a markdown document. Use it to answer the user’s question clearly and accurately. Document: ' +
					documentData,
			},
			{
				role: 'user',
				content: 'Question: ' + question,
			},
		],
	});

	return c.json({ message: aiResponse.response });
});


app.post('translateDocument', async (c) => {
	const { documentData, targetLang } = await c.req.json();

	//Generate a summary of the document
	const summaryResponse = await c.env.AI.run('@cf/facebook/bart-large-cnn', {
		input_text: documentData,
		max_length: 1000,
	});

	//translate the summary to the target language
	const response = await c.env.AI.run('@cf/meta/m2m100-1.2b', {
		text: summaryResponse.summary,
		source_lang: 'english',
		target_lang: targetLang,
	});

	return new Response(JSON.stringify(response));
});

export default app;
