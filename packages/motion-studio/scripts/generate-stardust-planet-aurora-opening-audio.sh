#!/usr/bin/env bash
# Synthesizes the music and sound effects of the Aurora intro video with FFmpeg.
# Everything is generated from math, so there are no third-party audio licenses.
# Usage: bash scripts/generate-stardust-planet-aurora-opening-audio.sh
set -euo pipefail

out="$(dirname "$0")/../projects/stardust-planet-aurora-opening/assets/audio"
mkdir -p "$out"

encode=(-ac 2 -ar 44100 -c:a libmp3lame -q:a 4)

# Escapes commas so FFmpeg reads them as part of an expression, not as filter separators.
esc() { printf '%s' "${1//,/\\,}"; }

# Ambient pad in A minor for the whole 30 s. It stays dark until Panda's question at 23 s,
# then two brighter notes fade in. A slow tremolo keeps it breathing.
pad='(sin(2*PI*110*t)+sin(2*PI*164.81*t)+0.8*sin(2*PI*220*t)+0.6*sin(2*PI*261.63*t))/3.4*(1+0.25*sin(2*PI*0.2*t))'
bright='(sin(2*PI*329.63*t)+0.8*sin(2*PI*392*t))/1.8*clip((t-23)/2.5,0,1)*(1+0.2*sin(2*PI*0.33*t))'
hum='0.25*sin(2*PI*55*t)'
envelope='clip(t/2.5,0,1)*clip((30-t)/2.5,0,1)'
ffmpeg -v error -y -f lavfi \
  -i "aevalsrc=$(esc "0.22*(${pad}+0.55*${bright}+${hum})*${envelope}")|$(esc "0.22*(${pad//\*t)/*t*1.002)}+0.55*${bright}+${hum})*${envelope}"):s=44100:d=30" \
  -af "lowpass=f=2400,aecho=0.8:0.6:90|170:0.25|0.15,volume=1.6" "${encode[@]}" "$out/music.mp3"

# The recruit arrives: a hangar door hisses open and a heavy step lands.
ffmpeg -v error -y \
  -f lavfi -i "anoisesrc=color=pink:amplitude=0.5:d=1.3:seed=681" \
  -f lavfi -i "aevalsrc=$(esc '0.9*sin(2*PI*70*t)*exp(-9*max(t-0.95,0))*gte(t,0.95)'):s=44100:d=1.3" \
  -filter_complex "[0]bandpass=f=1800:width_type=q:w=0.8,afade=t=in:d=0.25,afade=t=out:st=0.7:d=0.4[door];[door][1]amix=inputs=2:normalize=0,volume=0.9" \
  "${encode[@]}" "$out/arrival.mp3"

# Faísca wakes: an exponential chirp from 180 Hz to 900 Hz, then a two-tone chime.
chirp='sin(2*PI*180*1.2*(pow(5,t/1.2)-1)/log(5))*lt(t,1.2)*clip(t/0.1,0,1)'
chime='(sin(2*PI*1318.5*t)+0.6*sin(2*PI*1975.5*t))*exp(-4*max(t-1.15,0))*gte(t,1.15)'
ffmpeg -v error -y -f lavfi \
  -i "aevalsrc=$(esc "0.35*${chirp}+0.3*${chime}"):s=44100:d=2.4" \
  -af "aecho=0.8:0.5:60:0.3" "${encode[@]}" "$out/wake.mp3"

# The question: two short rising blips, like a curious "hm?".
blip='sin(2*PI*660*t)*between(t,0,0.14)*exp(-6*t)+sin(2*PI*990*t)*between(t,0.24,0.46)*exp(-6*(t-0.24))'
ffmpeg -v error -y -f lavfi \
  -i "aevalsrc=$(esc "0.4*(${blip})"):s=44100:d=0.9" \
  -af "aecho=0.8:0.5:80:0.25" "${encode[@]}" "$out/question.mp3"

# Shaped noise: seeded noise multiplied by an envelope expression, then filtered.
# Usage: shaped <file> <duration> <seed> <color> <envelope> <filters>
shaped() {
  ffmpeg -v error -y \
    -f lavfi -i "anoisesrc=color=$4:amplitude=0.8:r=44100:d=$2:seed=$3" \
    -f lavfi -i "aevalsrc=$(esc "$5"):s=44100:d=$2" \
    -filter_complex "[0][1]amultiply,$6" "${encode[@]}" "$out/$1.mp3"
}

# Beat 1: a shuttle passes, swelling and fading as it flies by.
shaped whoosh 2.2 11 pink 'pow(sin(PI*t/2.2),3)' 'bandpass=f=900:width_type=q:w=0.6,volume=1.4'

# Beat 2: the push into the central hangar, rising until the opening's yellow fills the frame.
shaped push 1.6 12 pink 'pow(t/1.5,3)*lt(t,1.5)+exp(-25*max(t-1.5,0))*gte(t,1.5)' 'bandpass=f=1300:width_type=q:w=0.5,volume=1.2'

# Beat 3: distant footsteps of the recruits walking past, two overlapping gaits.
steps='(exp(-28*mod(t,0.46))+0.8*exp(-28*mod(t+0.2,0.51)))*clip(t/0.8,0,1)*clip((5.4-t)/0.8,0,1)'
shaped footsteps-far 5.4 13 brown "$steps" 'lowpass=f=500,volume=1.6'

# Beat 3: a recruit taps the hull twice; inharmonic partials make it sound hollow and metallic.
tap='(sin(2*PI*420*T)+0.6*sin(2*PI*1130*T)+0.35*sin(2*PI*1870*T))*exp(-22*T)'
ffmpeg -v error -y -f lavfi \
  -i "aevalsrc=$(esc "0.6*(${tap//T/t}+${tap//T/max(t-0.35,0)}*gte(t,0.35))"):s=44100:d=1" \
  -af "aecho=0.8:0.4:40:0.3" "${encode[@]}" "$out/tap.mp3"

# Beat 4: Panda and the recruit walk in, closer and clearer than the crowd.
steps_near='(exp(-35*mod(t,0.42))+0.9*exp(-35*mod(t+0.21,0.42)))*clip(t/0.3,0,1)*clip((2.3-t)/0.3,0,1)'
shaped footsteps-near 2.3 14 brown "$steps_near" 'lowpass=f=900,volume=2'

# Beat 6: the lights switch on in a fast chain of clicks (the bulbs, the porthole, the landing lights).
clicks=''
for at in 0 0.06 0.12 0.18 0.24 0.30 0.30 0.40; do clicks+="+exp(-500*max(t-${at},0))*gte(t,${at})"; done
shaped clicks 0.6 15 white "${clicks#+}" 'highpass=f=2000,volume=0.6'

# Beat 6: the engine coughs, a short sputter and then a heavy puff.
cough='0.5*exp(-30*t)+exp(-6*max(t-0.1,0))*gte(t,0.1)*clip((t-0.1)/0.02,0,1)'
shaped cough 1.2 16 brown "$cough" 'lowpass=f=420,volume=2.4'

echo "Audio written to $out"
