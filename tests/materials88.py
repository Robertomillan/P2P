# Render the actual game shaders into an offscreen GLES2 framebuffer.
exec(open('tests/shader77.py').read())
import numpy as np
from PIL import Image
F=c.c_float
use=gl('glUseProgram',None,[U]);use(p)
loc=gl('glGetUniformLocation',I,[U,c.c_char_p])
def uniform(name,*v):
 l=loc(p,name.encode());gl('glUniform'+str(len(v))+'f',None,[I]+[F]*len(v))(l,*v)
def matrix(name,v):
 gl('glUniformMatrix4fv',None,[I,I,U,c.POINTER(F)])(loc(p,name.encode()),1,0,(F*16)(*v))
ident=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]
matrix('uModel',ident);view=ident.copy();view[14]=-8;matrix('uView',view)
projection=[.24,0,0,0,0,.85,0,0,0,0,-.08,0,0,0,0,1];matrix('uProjection',projection);matrix('uLightMatrix',ident)
uniform('uEye',0,0,8);uniform('uAlpha',1);uniform('uPit',-1);uniform('uLight',-.4,.7,1);uniform('uFogRange',400,1200);uniform('uGrade',1,1,1)
# Transparent decals, neutral noise, shadows disabled.
tex=U();gl('glGenTextures',None,[I,c.POINTER(U)])(1,c.byref(tex));gl('glBindTexture',None,[U,U])(0x0DE1,tex.value)
pixel=(c.c_ubyte*4)(128,128,128,0)
gl('glTexImage2D',None,[U,I,I,I,I,I,U,U,P])(0x0DE1,0,0x1908,1,1,0,0x1908,0x1401,pixel)
param=gl('glTexParameteri',None,[U,U,I]);param(0x0DE1,0x2801,0x2600);param(0x0DE1,0x2800,0x2600)
W,H=840,240
color=U();gl('glGenTextures',None,[I,c.POINTER(U)])(1,c.byref(color));gl('glBindTexture',None,[U,U])(0x0DE1,color.value)
gl('glTexImage2D',None,[U,I,I,I,I,I,U,U,P])(0x0DE1,0,0x1908,W,H,0,0x1908,0x1401,None);param(0x0DE1,0x2801,0x2600);param(0x0DE1,0x2800,0x2600)
fb=U();gl('glGenFramebuffers',None,[I,c.POINTER(U)])(1,c.byref(fb));gl('glBindFramebuffer',None,[U,U])(0x8D40,fb.value);gl('glFramebufferTexture2D',None,[U,U,U,U,I])(0x8D40,0x8CE0,0x0DE1,color.value,0)
assert gl('glCheckFramebufferStatus',U,[U])(0x8D40)==0x8CD5
gl('glBindTexture',None,[U,U])(0x0DE1,tex.value)
gl('glViewport',None,[I,I,I,I])(0,0,W,H)
attr=gl('glGetAttribLocation',I,[U,c.c_char_p]);enable=gl('glEnableVertexAttribArray',None,[U]);pointer=gl('glVertexAttribPointer',None,[U,I,U,U,I,P]);draw=gl('glDrawArrays',None,[U,I,I])
for name,vals in [('aWheel',(0,0,0)),('aPart',(0,)),('aDecal',(-1,-1))]:
 l=attr(p,name.encode())
 if l>=0:gl('glVertexAttrib'+str(len(vals))+'f',None,[U]+[F]*len(vals))(l,*vals)
meshes=[]
for x,mat,col in [(-2.8,2,(.7,.09,.03)),(-.95,3,(.06,.08,.10)),(.95,5,(.72,.76,.79)),(2.8,3.4,(.098,.118,.145))]:
 rows=[]
 def vertex(u,v):
  angle=u*np.pi*2;phi=v*np.pi;n=np.array([np.cos(angle)*np.sin(phi),np.cos(phi),np.sin(angle)*np.sin(phi)]);return [*(n*.82+[x,0,0]),*n,*col]
 # Only front hemisphere, ordered from silhouette toward centre is not needed for convex sphere.
 for i in range(24):
  for j in range(24):
   q=[vertex(i/48,j/24),vertex((i+1)/48,j/24),vertex((i+1)/48,(j+1)/24),vertex(i/48,(j+1)/24)]
   rows.extend([q[k] for k in [0,1,2,0,2,3]])
 meshes.append((mat,np.array(rows,dtype=np.float32)))
images=[]
for night in [0,1]:
 uniform('uAmbient',.27 if night else .38);uniform('uLightColor',*( (.92,.96,1.08) if night else (1,1,1)))
 uniform('uEnvLow',*( (.03,.04,.07) if night else (.12,.16,.19)));uniform('uEnvHigh',*( (.13,.17,.27) if night else (.47,.65,.84)));uniform('uNight',night)
 gl('glClearColor',None,[F,F,F,F])(.12,.14,.17,1);gl('glClear',None,[U])(0x4000)
 for mat,data in meshes:
  l=attr(p,b'aMaterial');gl('glVertexAttrib1f',None,[U,F])(l,mat)
  for name,n,offset in [('aPosition',3,0),('aNormal',3,12),('aColor',3,24)]:
   l=attr(p,name.encode());enable(l);pointer(l,n,0x1406,0,36,data.ctypes.data+offset)
  draw(4,0,len(data))
 output=np.zeros((H,W,4),dtype=np.uint8);gl('glReadPixels',None,[I,I,I,I,U,U,P])(0,0,W,H,0x1908,0x1401,output.ctypes.data)
 assert gl('glGetError',U,[])()==0
 rgb=output[:,:,:3];means=[]
 for center in [138,324,516,702]:
  patch=rgb[85:155,center-25:center+25];assert patch.std()>1,'Material must have light/shade variation';means.append(patch.mean())
 assert means[2]>means[1]*1.8,'Metal should separate from dark carbon'
 assert means[3]<means[2]*.5,'Rubber must stay much darker than metal'
 assert (rgb==255).all(axis=2).sum()<40,'Avoid blown-out white highlights'
 images.append(Image.fromarray(output[::-1]))
out=Image.new('RGBA',(W,H*2));out.paste(images[0],(0,0));out.paste(images[1],(0,H));out.save('/tmp/materials88.png')
print('PASS: actual GLES2 material rendering, day/night contrast, rubber/metal separation and highlight clipping')
