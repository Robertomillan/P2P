# Exercise the actual shader with the renderer's deterministic, mipmapped grain.
from pathlib import Path
source=Path('tests/materials88.py').read_text()
old="pixel=(c.c_ubyte*4)(128,128,128,0)"
new='''seed=9137
pixels=[]
for i in range(128*128):
 seed=(seed*1664525+1013904223)&0xffffffff
 v=int(80+(seed>>24)*.38)
 pixels.extend([v,v,v,0])
pixel=(c.c_ubyte*len(pixels))(*pixels)'''
source=source.replace(old,new).replace('0x1908,1,1,0,0x1908,0x1401,pixel','0x1908,128,128,0,0x1908,0x1401,pixel')
source=source.replace('W,H=840,240', "param(0x0DE1,0x2801,0x2703);param(0x0DE1,0x2800,0x2601)\ngl('glGenerateMipmap',None,[U])(0x0DE1)\nW,H=840,240")
source=source.replace("/tmp/materials88.png","/tmp/textures89.png")
exec(compile(source,'textured-materials','exec'))
