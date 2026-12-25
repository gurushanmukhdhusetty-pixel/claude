# join.sh h|v out.mp4 : picture parts + sound -> H.264 for upload
cd /home/user/claude/intro/original/build
ffmpeg -y -loglevel error -f concat -safe 0 -i $1.txt -i ../../build/mix.wav -map 0:v -map 1:a -vf "scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int,format=yuv420p" \
 -c:v libx264 -preset slow -crf 13 -profile:v high -level 4.2 -bf 2 -g 30 -color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv -c:a aac -b:a 320k -ar 48000 -t 5 -movflags +faststart "/home/user/claude/intro/out/$2"
