"""鲸词配音生成：使用 edge-tts 神经网络语音（Ava/Andrew/Emma/Brian/Hollie/Oliver）。
输入 jobs JSON: [{out, text, voice, rate}]
用法: python scripts/generate_audio.py audio_jobs.json [--concurrency 5]
已有非空文件会跳过，可断点续跑。
"""
import asyncio, json, pathlib, sys, time
sys.path.insert(0, r"D:\DeepSeekHarness\home\agent-tools\edge-tts-py")
import edge_tts

ROOT = pathlib.Path(__file__).resolve().parent.parent
jobs_path = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / 'audio_jobs.json')
jobs = json.loads(jobs_path.read_text(encoding='utf-8-sig'))
concurrency = 5
if '--concurrency' in sys.argv:
    concurrency = int(sys.argv[sys.argv.index('--concurrency') + 1])

async def synth(job, sem, counter, done):
    out = ROOT / job['out']
    if out.exists() and out.stat().st_size > 1000:
        done['skipped'] += 1
        return True
    out.parent.mkdir(parents=True, exist_ok=True)
    async with sem:
        for attempt in range(4):
            try:
                comm = edge_tts.Communicate(job['text'], job['voice'], rate=job.get('rate', '-4%'), connect_timeout=15, receive_timeout=30, max_retries=1)
                buf = bytearray()
                async for ch in comm.stream():
                    if ch.get('type') == 'audio' and ch.get('data'):
                        buf += ch['data']
                if len(buf) < 1000:
                    raise RuntimeError('no audio (%d bytes)' % len(buf))
                tmp = out.with_suffix(out.suffix + '.part')
                tmp.write_bytes(buf)
                tmp.replace(out)
                done['ok'] += 1
                counter[0] += 1
                if counter[0] % 25 == 0:
                    print(f"done {counter[0]} | ok={done['ok']} failed={done['failed']} skipped={done['skipped']} | {job['out']}", flush=True)
                return True
            except Exception as e:
                if attempt == 3:
                    done['failed'] += 1
                    print('FAILED', job['out'], repr(e)[:200], flush=True)
                    return False
                await asyncio.sleep(1.5 + attempt * 2.0)

async def main():
    sem = asyncio.Semaphore(concurrency)
    counter = [0]
    done = {'ok': 0, 'failed': 0, 'skipped': 0}
    t0 = time.time()
    tasks = [asyncio.create_task(synth(j, sem, counter, done)) for j in jobs]
    await asyncio.gather(*tasks)
    print(f"FINISHED total={len(jobs)} ok={done['ok']} skipped={done['skipped']} failed={done['failed']} in {round(time.time()-t0,1)}s", flush=True)

asyncio.run(main())
