# Luma Development Thoughts & Future Ideas 🧠

## 🚀 UX & Visual Feedback
- **Highlight Mode (Object Detection):** For the top results, use a second AI pass (like OWL-ViT) to draw a soft glow or bounding box over the specific area that matched the query.
- **Explainability (XAI):** Show "Attention Maps" to visualize what part of the image CLIP is "looking at" when it makes a match.

## 🏆 Ranking & Presentation (Refined)
- **Pro-Explorer Approach:** Avoid Pinterest-style "Hero" layouts. Users need high information density to find specific memories.
- **Visual Confidence:** Use subtle borders or glows to indicate match strength (Cyan for high confidence, muted for low).
- **Confidence Scoring:** Display a small, non-intrusive relevance percentage or bar on each card.
- **Contextual Grouping:** Group search results by date or folder, even within semantic searches, to maintain a "File System" mental model.

## 🛠️ Performance & Scalability
- **Request Batching:** Group multiple image embedding requests in the gRPC bridge to utilize GPU/CPU more efficiently during bulk scans.
- **Multimodal Search:** Allow mixing image + text queries (e.g., "this image, but in the rain").
