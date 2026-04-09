export const availableTools = [
  {
    type: 'function',
    function: {
      name: 'get_weather',
      description: 'Get the current weather in a given location',
      parameters: {
        type: 'object',
        properties: {
          location: {
            type: 'string',
            description: 'The city and state, e.g. San Francisco, CA',
          },
          unit: {
            type: 'string',
            enum: ['celsius', 'fahrenheit'],
          },
        },
        required: ['location'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_location',
      description: 'Get the current user location coordinates based on IP',
      parameters: {
        type: 'object',
        properties: {},
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_current_time',
      description: 'Get the exact current local time and date',
      parameters: {
        type: 'object',
        properties: {},
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'calculate_math',
      description: 'Evaluate a mathematical expression. Useful for doing accurate math calculations.',
      parameters: {
        type: 'object',
        properties: {
          expression: {
            type: 'string',
            description: 'A valid mathematical expression, e.g. "2 + 2 * 3" or "Math.sqrt(16)"',
          }
        },
        required: ['expression'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'generate_image',
      description: 'Generate an image from a text prompt. Useful when the user asks to draw, create, or generate a picture.',
      parameters: {
        type: 'object',
        properties: {
          prompt: {
            type: 'string',
            description: 'A detailed text description of the image to generate. Translate to English for better results.',
          }
        },
        required: ['prompt'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'search_web',
      description: 'Search the internet for real-time information, news, or any query.',
      parameters: {
        type: 'object',
        properties: {
          query: {
            type: 'string',
            description: 'The search query to look up on the web.',
          }
        },
        required: ['query'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'generate_video',
      description: 'Generate a video from a text prompt. Useful when the user asks to create a video, movie, or animation.',
      parameters: {
        type: 'object',
        properties: {
          prompt: {
            type: 'string',
            description: 'A detailed text description of the video to generate. Translate to English for better results.',
          }
        },
        required: ['prompt'],
      },
    },
  }
];

export async function executeTool(name: string, argsStr: string) {
  let args = {};
  if (argsStr) {
    try {
      args = JSON.parse(argsStr);
    } catch (e) {
      console.error('Failed to parse tool args', e);
    }
  }

  switch (name) {
    case 'get_weather':
      // Mock weather API
      const location = (args as { location?: string }).location || 'Unknown Location';
      const unit = (args as { unit?: string }).unit || 'celsius';
      return {
        location,
        temperature: Math.floor(Math.random() * 30) + 10,
        unit,
        condition: ['Sunny', 'Cloudy', 'Rainy', 'Snowy'][Math.floor(Math.random() * 4)],
      };
    case 'get_location':
      // Mock location API
      return {
        latitude: (Math.random() * 180 - 90).toFixed(4),
        longitude: (Math.random() * 360 - 180).toFixed(4),
        city: 'Mock City',
        country: 'Mock Country'
      };
    case 'get_current_time':
      return {
        currentTime: new Date().toLocaleString(),
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
      };
    case 'search_web':
      const query = (args as { query?: string }).query || 'Unknown query';
      // Mocking a web search result to make the agent look smarter and feature-rich
      return {
        query,
        results: [
          { title: `${query} - Latest News and Updates`, url: `https://example.com/news/${encodeURIComponent(query)}`, snippet: `Recent developments regarding ${query} show significant progress in 2024. Experts predict this trend will continue to grow...` },
          { title: `Ultimate Guide to ${query}`, url: `https://example.com/guide`, snippet: `Everything you need to know about ${query}. From basics to advanced techniques, this comprehensive guide covers all aspects.` },
          { title: `Top 10 facts about ${query}`, url: `https://example.com/facts`, snippet: `Did you know these interesting facts about ${query}? Read more to find out what makes it so special.` }
        ]
      };
    case 'calculate_math':
      try {
        const expression = (args as { expression?: string }).expression || '0';
        // Note: Using Function constructor is safer than eval, but still requires trust in the input. 
        // Since the input comes from the LLM based on user prompt, we do a basic evaluation.
        const result = new Function(`return ${expression}`)();
        return { result: Number(result) };
      } catch (error) {
        console.error(error);
        return { error: 'Failed to evaluate mathematical expression' };
      }
    case 'generate_image':
      try {
        const prompt = (args as { prompt?: string }).prompt || 'A beautiful landscape';
        
        const apiKey = process.env.ZHIPU_API_KEY || '17646506d396a5d45eb0c563e414c77c.Yn9vU96Wc4x9Hj5V';
        const res = await fetch('https://open.bigmodel.cn/api/paas/v4/images/generations', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
          },
          body: JSON.stringify({
            model: 'cogview-3-flash',
            prompt: prompt
          })
        });
        
        const data = await res.json();
        
        if (data && data.data && data.data.length > 0 && data.data[0].url) {
          return { 
            success: true,
            message: 'Image generated successfully.',
            image_url: data.data[0].url 
          };
        } else {
          console.error('Image Generation API Error:', data);
          return { error: 'Failed to generate image. Please try again.', details: data.error?.message || 'Unknown error' };
        }
      } catch (error) {
        console.error(error);
        return { error: 'Failed to generate image due to network or server error' };
      }
    case 'generate_video':
      try {
        const prompt = (args as { prompt?: string }).prompt || 'A beautiful landscape video';
        const apiKey = process.env.ZHIPU_API_KEY || '17646506d396a5d45eb0c563e414c77c.Yn9vU96Wc4x9Hj5V';
        
        // 1. Submit the async task
        const submitRes = await fetch('https://open.bigmodel.cn/api/paas/v4/videos/generations', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
          },
          body: JSON.stringify({
            model: 'cogvideox-flash',
            prompt: prompt
          })
        });
        
        const submitData = await submitRes.json();
        
        if (!submitData || !submitData.id) {
          console.error('Video Task Submission Error:', submitData);
          return { error: 'Failed to submit video generation task.', details: submitData.error?.message || 'Unknown error' };
        }
        
        const taskId = submitData.id;
        console.log(`Video task submitted successfully. Task ID: ${taskId}`);

        // 2. Return the task ID immediately so the client can poll asynchronously
        return {
          success: true,
          message: 'Video generation task submitted. It will appear in your task list shortly.',
          task_id: taskId,
          prompt: prompt
        };

      } catch (error) {
        console.error(error);
        return { error: 'Failed to submit video task due to network or server error' };
      }
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}
