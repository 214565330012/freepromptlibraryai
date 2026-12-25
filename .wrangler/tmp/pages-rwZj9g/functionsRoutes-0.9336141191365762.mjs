import { onRequestOptions as __api_complaints_reply_js_onRequestOptions } from "E:\\CODE\\freepromptlibraryai\\functions\\api\\complaints\\reply.js"
import { onRequestPost as __api_complaints_reply_js_onRequestPost } from "E:\\CODE\\freepromptlibraryai\\functions\\api\\complaints\\reply.js"
import { onRequestOptions as __api_complaints_submit_js_onRequestOptions } from "E:\\CODE\\freepromptlibraryai\\functions\\api\\complaints\\submit.js"
import { onRequestPost as __api_complaints_submit_js_onRequestPost } from "E:\\CODE\\freepromptlibraryai\\functions\\api\\complaints\\submit.js"
import { onRequestOptions as __api_complaints_track_js_onRequestOptions } from "E:\\CODE\\freepromptlibraryai\\functions\\api\\complaints\\track.js"
import { onRequestPost as __api_complaints_track_js_onRequestPost } from "E:\\CODE\\freepromptlibraryai\\functions\\api\\complaints\\track.js"
import { onRequestPost as __api_push_send_js_onRequestPost } from "E:\\CODE\\freepromptlibraryai\\functions\\api\\push\\send.js"
import { onRequestGet as __categories__slug__js_onRequestGet } from "E:\\CODE\\freepromptlibraryai\\functions\\categories\\[slug].js"
import { onRequestGet as __photo_prompts__slug__js_onRequestGet } from "E:\\CODE\\freepromptlibraryai\\functions\\photo-prompts\\[slug].js"
import { onRequestGet as __sapua_prompts__slug__js_onRequestGet } from "E:\\CODE\\freepromptlibraryai\\functions\\sapua-prompts\\[slug].js"
import { onRequestGet as __video_prompts__slug__js_onRequestGet } from "E:\\CODE\\freepromptlibraryai\\functions\\video-prompts\\[slug].js"
import { onRequestGet as __prompt_html_js_onRequestGet } from "E:\\CODE\\freepromptlibraryai\\functions\\prompt.html.js"
import { onRequestGet as __sitemap_xml_js_onRequestGet } from "E:\\CODE\\freepromptlibraryai\\functions\\sitemap.xml.js"
import { onRequest as ___middleware_js_onRequest } from "E:\\CODE\\freepromptlibraryai\\functions\\_middleware.js"

export const routes = [
    {
      routePath: "/api/complaints/reply",
      mountPath: "/api/complaints",
      method: "OPTIONS",
      middlewares: [],
      modules: [__api_complaints_reply_js_onRequestOptions],
    },
  {
      routePath: "/api/complaints/reply",
      mountPath: "/api/complaints",
      method: "POST",
      middlewares: [],
      modules: [__api_complaints_reply_js_onRequestPost],
    },
  {
      routePath: "/api/complaints/submit",
      mountPath: "/api/complaints",
      method: "OPTIONS",
      middlewares: [],
      modules: [__api_complaints_submit_js_onRequestOptions],
    },
  {
      routePath: "/api/complaints/submit",
      mountPath: "/api/complaints",
      method: "POST",
      middlewares: [],
      modules: [__api_complaints_submit_js_onRequestPost],
    },
  {
      routePath: "/api/complaints/track",
      mountPath: "/api/complaints",
      method: "OPTIONS",
      middlewares: [],
      modules: [__api_complaints_track_js_onRequestOptions],
    },
  {
      routePath: "/api/complaints/track",
      mountPath: "/api/complaints",
      method: "POST",
      middlewares: [],
      modules: [__api_complaints_track_js_onRequestPost],
    },
  {
      routePath: "/api/push/send",
      mountPath: "/api/push",
      method: "POST",
      middlewares: [],
      modules: [__api_push_send_js_onRequestPost],
    },
  {
      routePath: "/categories/:slug",
      mountPath: "/categories",
      method: "GET",
      middlewares: [],
      modules: [__categories__slug__js_onRequestGet],
    },
  {
      routePath: "/photo-prompts/:slug",
      mountPath: "/photo-prompts",
      method: "GET",
      middlewares: [],
      modules: [__photo_prompts__slug__js_onRequestGet],
    },
  {
      routePath: "/sapua-prompts/:slug",
      mountPath: "/sapua-prompts",
      method: "GET",
      middlewares: [],
      modules: [__sapua_prompts__slug__js_onRequestGet],
    },
  {
      routePath: "/video-prompts/:slug",
      mountPath: "/video-prompts",
      method: "GET",
      middlewares: [],
      modules: [__video_prompts__slug__js_onRequestGet],
    },
  {
      routePath: "/prompt.html",
      mountPath: "/",
      method: "GET",
      middlewares: [],
      modules: [__prompt_html_js_onRequestGet],
    },
  {
      routePath: "/sitemap.xml",
      mountPath: "/",
      method: "GET",
      middlewares: [],
      modules: [__sitemap_xml_js_onRequestGet],
    },
  {
      routePath: "/",
      mountPath: "/",
      method: "",
      middlewares: [___middleware_js_onRequest],
      modules: [],
    },
  ]