import grpc
from concurrent import futures
import luma_pb2
import luma_pb2_grpc
import torch
from transformers import CLIPProcessor, CLIPModel
from PIL import Image
import io
import logging
import time

# Configure logging to be more visible
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger("AI-SERVICE")

class AIService(luma_pb2_grpc.AIServiceServicer):
    def __init__(self):
        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        self.model_name = "openai/clip-vit-base-patch32"
        logger.info(f"🚀 Loading model {self.model_name} on {self.device}...")
        
        try:
            self.model = CLIPModel.from_pretrained(self.model_name).to(self.device)
            self.processor = CLIPProcessor.from_pretrained(self.model_name)
            logger.info("✅ Model loaded and ready.")
        except Exception as e:
            logger.error(f"❌ Failed to load model: {e}")
            raise e

    def GetTextEmbedding(self, request, context):
        start_time = time.time()
        logger.info(f"📥 Received TextEmbedding request: '{request.text[:50]}...'")
        try:
            inputs = self.processor(text=[request.text], return_tensors="pt", padding=True).to(self.device)
            with torch.no_grad():
                # Using the direct call which is more robust across transformer versions
                outputs = self.model.get_text_features(**inputs)
            
            # If outputs is not a tensor, try to get the pooler_output (though get_text_features should return a tensor)
            if not isinstance(outputs, torch.Tensor):
                logger.warning(f"⚠️ Unexpected output type: {type(outputs)}. Attempting extraction.")
                if hasattr(outputs, 'pooler_output'):
                    text_features = outputs.pooler_output
                else:
                    text_features = outputs[0]
            else:
                text_features = outputs

            # Normalize
            text_features = text_features / text_features.norm(dim=-1, keepdim=True)
            embedding = text_features[0].cpu().tolist()
            
            duration = (time.time() - start_time) * 1000
            logger.info(f"✅ Generated text embedding in {duration:.2f}ms. Dimensions: {len(embedding)}")
            return luma_pb2.EmbeddingResponse(values=embedding, dimensions=len(embedding))
            
        except Exception as e:
            logger.error(f"❌ Error in GetTextEmbedding: {e}", exc_info=True)
            context.set_code(grpc.StatusCode.INTERNAL)
            context.set_details(str(e))
            return luma_pb2.EmbeddingResponse()

    def GetImageEmbedding(self, request, context):
        start_time = time.time()
        logger.info(f"📥 Received ImageEmbedding request for file: {request.filename}")
        try:
            image = Image.open(io.BytesIO(request.image_data))
            if image.mode != "RGB":
                image = image.convert("RGB")
                
            inputs = self.processor(images=image, return_tensors="pt").to(self.device)
            with torch.no_grad():
                outputs = self.model.get_image_features(**inputs)

            if not isinstance(outputs, torch.Tensor):
                logger.warning(f"⚠️ Unexpected output type: {type(outputs)}. Attempting extraction.")
                if hasattr(outputs, 'pooler_output'):
                    image_features = outputs.pooler_output
                else:
                    image_features = outputs[0]
            else:
                image_features = outputs

            # Normalize
            image_features = image_features / image_features.norm(dim=-1, keepdim=True)
            embedding = image_features[0].cpu().tolist()
            
            duration = (time.time() - start_time) * 1000
            logger.info(f"✅ Generated image embedding in {duration:.2f}ms. Dimensions: {len(embedding)}")
            return luma_pb2.EmbeddingResponse(values=embedding, dimensions=len(embedding))
            
        except Exception as e:
            logger.error(f"❌ Error in GetImageEmbedding: {e}", exc_info=True)
            context.set_code(grpc.StatusCode.INTERNAL)
            context.set_details(str(e))
            return luma_pb2.EmbeddingResponse()

def serve():
    server = grpc.server(futures.ThreadPoolExecutor(max_workers=10))
    luma_pb2_grpc.add_AIServiceServicer_to_server(AIService(), server)
    server.add_insecure_port('[::]:50051')
    logger.info("📡 AI Service gRPC server starting on port 50051...")
    server.start()
    server.wait_for_termination()

if __name__ == '__main__':
    serve()
