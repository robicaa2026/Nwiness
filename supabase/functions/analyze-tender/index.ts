import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-user-id, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    // Validate authorization
    const authHeader = req.headers.get("Authorization");
    const apiKey = req.headers.get("apikey");
    if (!authHeader || !apiKey) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Verify the user exists in system_users using service role
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Extract user ID from a custom header
    const userId = req.headers.get("x-user-id");
    if (!userId) {
      return new Response(JSON.stringify({ error: "Missing user identification" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: user, error: userError } = await supabaseAdmin
      .from("system_users")
      .select("id, is_active")
      .eq("id", userId)
      .eq("is_active", true)
      .single();

    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Invalid user" }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { prompt, tenderName, files, existingFiles } = await req.json();

    // Input validation
    if (!tenderName || typeof tenderName !== "string" || tenderName.length > 500) {
      return new Response(JSON.stringify({ error: "Invalid tender name" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!prompt || typeof prompt !== "string" || prompt.length > 10000) {
      return new Response(JSON.stringify({ error: "Invalid prompt" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    // Supported MIME types for inline data with Gemini
    const supportedMimeTypes = [
      'application/pdf',
      'image/png', 'image/jpeg', 'image/webp', 'image/gif',
      'text/plain', 'text/html', 'text/csv',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ];

    // Build message content with files
    const userContentParts: any[] = [
      { type: "text", text: `נא לנתח את המכרז הבא: ${tenderName}. בצע מיפוי נושאים חשובים.

בסוף התשובה, הוסף בלוק JSON בפורמט הבא (חובה!):
\`\`\`json
{
  "customer_name": "שם הלקוח שזוהה מהמסמך",
  "customer_sector": "ממשלתי / ביטחוני / פרטי / ציבורי / אקדמיה / בריאות / null",
  "tender_name": "שם המכרז/הזדמנות שזוהה מהמסמך",
  "estimated_scope": "היקף כספי מוערך באלפי שקלים (מספר בלבד) או null",
  "deal_type": "סוג העסקה שזוהה או null",
  "duration_months": "משך הפרויקט בחודשים (מספר בלבד) או null",
  "tender_type": "סוג המכרז שזוהה או null",
  "clarification_date": "YYYY-MM-DD או null",
  "submission_date": "YYYY-MM-DD או null",
  "prerequisites": [
    {
      "description": "תאור תנאי הסף",
      "clause_reference": "מספר הסעיף במכרז",
      "type": "מינהלי או מקצועי"
    }
  ]
}
\`\`\`

חשוב מאוד:
1. זהה את כל תנאי הסף מהמכרז. תנאי סף מינהלי כולל רישיונות, ערבויות, אישורים פורמליים. תנאי סף מקצועי כולל ניסיון, כוח אדם, הסמכות טכניות.
2. חלץ את כל הנתונים הכלליים: שם לקוח, מגזר, שם מכרז, היקף כספי, סוג עסקה, משך בחודשים, סוג מכרז.
3. חלץ את כל המועדים: מועד שאלות הבהרה, מועד הגשה.
` },
    ];

    // Add files as inline data (only supported types, with size limit)
    const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB per file
    const MAX_FILES = 10;

    if (files && Array.isArray(files)) {
      const limitedFiles = files.slice(0, MAX_FILES);
      for (const file of limitedFiles) {
        if (file.base64 && file.type) {
          // Validate file size (base64 is ~33% larger than binary)
          if (file.base64.length > MAX_FILE_SIZE * 1.34) {
            continue; // Skip oversized files
          }

          if (supportedMimeTypes.includes(file.type)) {
            userContentParts.push({
              type: "image_url",
              image_url: {
                url: `data:${file.type};base64,${file.base64}`,
              },
            });
          }
          // Always add file name as context
          userContentParts.push({
            type: "text",
            text: `[קובץ מצורף: ${file.name} (${file.type})]`,
          });
        }
      }
    }

    // Download existing files from storage server-side using service role
    if (existingFiles && Array.isArray(existingFiles)) {
      const limitedExisting = existingFiles.slice(0, MAX_FILES);
      for (const ef of limitedExisting) {
        if (!ef.path || !ef.name) continue;
        try {
          const { data: fileData, error: dlError } = await supabaseAdmin.storage
            .from('tender-attachments')
            .download(ef.path);
          
          if (dlError || !fileData) {
            console.error(`Failed to download ${ef.name}:`, dlError?.message);
            continue;
          }

          const buffer = await fileData.arrayBuffer();
          const bytes = new Uint8Array(buffer);
          let binary = '';
          const chunkSize = 8192;
          for (let i = 0; i < bytes.length; i += chunkSize) {
            const chunk = bytes.subarray(i, i + chunkSize);
            for (let j = 0; j < chunk.length; j++) {
              binary += String.fromCharCode(chunk[j]);
            }
          }
          const base64 = btoa(binary);

          const mimeType = ef.type || 'application/octet-stream';
          if (supportedMimeTypes.includes(mimeType)) {
            userContentParts.push({
              type: "image_url",
              image_url: {
                url: `data:${mimeType};base64,${base64}`,
              },
            });
          }
          userContentParts.push({
            type: "text",
            text: `[קובץ מצורף: ${ef.name} (${mimeType})]`,
          });
          console.log(`Downloaded from storage: ${ef.name} (${base64.length} bytes base64)`);
        } catch (e) {
          console.error(`Error downloading ${ef.name}:`, e);
        }
      }
    }

    const totalFiles = (files?.length || 0) + (existingFiles?.length || 0);
    console.log(`User ${userId} analyzing tender "${tenderName}" with ${totalFiles} files`);

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: prompt },
          { role: "user", content: userContentParts },
        ],
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "חריגה ממגבלת בקשות, נסה שוב מאוחר יותר" }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "נדרש תשלום, נא להוסיף קרדיטים" }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status);
      throw new Error("AI gateway error");
    }

    const data = await response.json();
    const analysis = data.choices?.[0]?.message?.content || "";

    // Extract structured JSON from AI response
    let extracted: Record<string, any> = {};
    const jsonMatch = analysis.match(/```json\s*([\s\S]*?)\s*```/);
    if (jsonMatch) {
      try {
        extracted = JSON.parse(jsonMatch[1]);
        console.log("Extracted JSON keys:", Object.keys(extracted));
        console.log("Extracted data:", JSON.stringify(extracted).substring(0, 500));
      } catch (parseErr) {
        console.warn("Failed to parse extracted JSON:", parseErr);
        // Try to fix common issues
        try {
          let cleaned = jsonMatch[1]
            .replace(/,\s*}/g, '}')
            .replace(/,\s*]/g, ']')
            .replace(/[\x00-\x1F\x7F]/g, '');
          extracted = JSON.parse(cleaned);
          console.log("Extracted JSON after cleanup:", Object.keys(extracted));
        } catch {
          console.warn("Failed even after cleanup");
        }
      }
    } else {
      console.warn("No JSON block found in AI response. Response length:", analysis.length);
      console.warn("Response tail:", analysis.substring(analysis.length - 200));
    }

    return new Response(JSON.stringify({ analysis, extracted }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("analyze-tender error:", e);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
