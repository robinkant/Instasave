import fetch from 'node-fetch';

export  const getInstaMedia = async (req, res) =>{
    const { url } = req.query; // Changed from searchParams to req.query
    console.log(url)

  if (!url) {
    return res.status(400).json({ 
      error: 'No URL provided. Please enter an Instagram post or reel URL.' 
    });
  }

  // Extract shortcode (same logic)
  const match = url.match(/\/(p|reel)\/([a-zA-Z0-9_-]+)\/?/);
  const shortcode = match ? match[2] : null;

  if (!shortcode) {
    console.error(`Invalid URL provided: ${url}`);
    return res.status(400).json({
      error: `Invalid Instagram URL: ${url}. Ensure it follows the format https://www.instagram.com/p/SHORTCODE/ or https://www.instagram.com/reel/SHORTCODE/`
    });
  }

  try {
    // Same GraphQL setup
    const variables = { shortcode };
    const userAgents = [
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36',
      // ... (keep your existing user agents)
    ];
    const randomUserAgent = userAgents[Math.floor(Math.random() * userAgents.length)];

    const headers = {
     'Content-Type': 'application/x-www-form-urlencoded',
      'User-Agent': randomUserAgent,
      'X-IG-App-ID': '936619743392459', 
      'X-FB-LSD': 'AVqbxe3J_YA',  
      'X-ASBD-ID': '129477',  
      'Sec-Fetch-Site': 'same-origin',
      'Accept': '*/*',
      'Origin': 'https://www.instagram.com',
      'Referer': 'https://www.instagram.com/',
      'Sec-Fetch-Mode': 'cors',
      'Sec-Fetch-Dest': 'empty',
    };

    const graphqlUrl = new URL('https://www.instagram.com/api/graphql');
    graphqlUrl.searchParams.set('variables', JSON.stringify(variables));
    graphqlUrl.searchParams.set('doc_id', '10015901848480474');
    graphqlUrl.searchParams.set('lsd', 'AVqbxe3J_YA');

    const response = await fetch(graphqlUrl, {
      method: 'POST',
      headers,
    });

    console.log( "instaresponse", response)
    if (!response.ok) {
      throw new Error(`Instagram API request failed with status ${response.status}`);
    }

    const data = await response.json();
    const post = data?.data?.xdt_shortcode_media;

    if (!post) {
      return res.status(404).json({ error: 'No media found or content is private.' });
    }

    // Media extraction (same logic)
    let media = [];
    
    if (post.__typename === 'XDTGraphVideo') {
      media.push({ type: 'video', url: post.video_url });
    } else if (post.__typename === 'XDTGraphImage') {
      media.push({ type: 'image', url: post.display_url });
    } else if (post.__typename === 'XDTGraphSidecar') {
      // Carousel (multiple media)
      post.edge_sidecar_to_children.edges.forEach(edge => {
        const node = edge.node;
        if (node.__typename === 'XDTGraphVideo') {
          media.push({ type: 'video', url: node.video_url });
        } else {
          media.push({ type: 'image', url: node.display_url });
        }
      });
    }
    // ... (keep your existing media extraction logic)
console.log( "media", media)
    return res.json({ media });
  } catch (error) {
    console.error(`Error processing URL ${url}:`, error.message);
    return res.status(500).json({ error: `Failed to fetch media: ${error.message}` });
  }

}

export const downloadMedia = async (req, res) => {
  const { mediaUrl, type, index = '1' } = req.query;

  if (!mediaUrl || !type) {
    return res.status(400).json({ 
      error: 'Missing media URL or type' 
    });
  }

  try {
    const response = await fetch(mediaUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36',
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch media with status ${response.status}`);
    }

    // const contentLength = response.headers.get('content-length');
    // const maxSize = 50 * 1024 * 1024; // 50MB in bytes
    
    // if (contentLength && parseInt(contentLength) > maxSize) {
    //   return res.status(413).json({ 
    //     error: `File too large (${(contentLength / (1024 * 1024)).toFixed(2)}MB). Max allowed: 50MB` 
    //   });
    // }
    const extension = type === 'video' ? 'mp4' : 'jpg';
    res.setHeader('Content-Type', type === 'video' ? 'video/mp4' : 'image/jpeg');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="instagram-media-${index}.${extension}"`
    );

    // Stream the response
    response.body.pipe(res);
  } catch (error) {
    console.error(`Error streaming media ${mediaUrl}:`, error.message);
    res.status(500).json({ 
      error: `Failed to stream media: ${error.message}` 
    });
  }
};