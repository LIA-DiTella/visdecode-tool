import os
import discord
from discord.ext import commands
from dotenv import load_dotenv
import asyncio
import uvicorn
from fastapi import FastAPI
from pydantic import BaseModel

# --- Load environment variables ---
load_dotenv()
TOKEN = os.getenv("DISCORD_TOKEN")
CHANNEL_ID = int(os.getenv("ERROR_CHANNEL_ID"))

# --- Setup bot intents ---
intents = discord.Intents.default()
intents.message_content = True
bot = commands.Bot(command_prefix="!", intents=intents)

# --- Global channel reference ---
channel_cache = None
ready_event = asyncio.Event()

# --- FastAPI setup ---
app = FastAPI()

class Message(BaseModel):
    message: str

@app.post("/send_message")
async def send_message(data: Message):
    """Endpoint to send a message to Discord."""
    await ready_event.wait()
    await _send_to_channel(data.message)
    return {"status": "sent", "message": data.message}

# --- Bot events ---
@bot.event
async def on_ready():
    global channel_cache
    print(f"✅ Logged in as {bot.user}")
    channel_cache = bot.get_channel(CHANNEL_ID)
    ready_event.set()
    if channel_cache:
        await channel_cache.send("👋 Hello, I’m online now!")
    else:
        print("⚠️ Cannot find the configured channel.")

# --- Commands ---
@bot.command()
async def hello(ctx):
    await ctx.send("Hello world!")

@bot.command(name="status_bot")
async def status_bot(ctx):
    await ctx.send("✅ I am active and running!")

# --- Internal send function ---
async def _send_to_channel(message: str):
    if channel_cache is None:
        print("⚠️ Channel not ready yet. Cannot send message.")
        return
    try:
        await channel_cache.send(message)
    except discord.Forbidden:
        print("⚠️ Bot does not have permission to send messages in the channel.")

# --- Run bot and API together ---
def run_bot():
    loop = asyncio.get_event_loop()

    # Run FastAPI and the bot concurrently
    async def start_services():
        # Start FastAPI server in the background
        config = uvicorn.Config(app, host="0.0.0.0", port=5010, loop="asyncio", log_level="info")
        server = uvicorn.Server(config)

        bot_task = asyncio.create_task(bot.start(TOKEN))
        api_task = asyncio.create_task(server.serve())

        await asyncio.gather(bot_task, api_task)

    loop.run_until_complete(start_services())


if __name__ == "__main__":
    run_bot()
