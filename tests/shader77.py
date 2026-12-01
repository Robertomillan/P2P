import ctypes as c,re,json,os
os.environ['EGL_PLATFORM']='surfaceless'
e=c.CDLL('libEGL.so.1')
def ef(n,rest,args):
 f=getattr(e,n);f.restype=rest;f.argtypes=args;return f
P=c.c_void_p;I=c.c_int;U=c.c_uint
get=ef('eglGetProcAddress',P,[c.c_char_p]);display=ef('eglGetDisplay',P,[P])(None)
a,b=I(),I();assert ef('eglInitialize',U,[P,c.POINTER(I),c.POINTER(I)])(display,c.byref(a),c.byref(b))
assert ef('eglBindAPI',U,[U])(0x30A0)
attrs=(I*7)(0x3033,1,0x3040,4,0x3024,8,0x3038);config=P();num=I()
assert ef('eglChooseConfig',U,[P,c.POINTER(I),c.POINTER(P),I,c.POINTER(I)])(display,attrs,c.byref(config),1,c.byref(num)) and num.value
ctx=ef('eglCreateContext',P,[P,P,P,c.POINTER(I)])(display,config,None,(I*3)(0x3098,2,0x3038));assert ctx
assert ef('eglMakeCurrent',U,[P,P,P,P])(display,None,None,ctx)
def gl(n,rest,args):return c.CFUNCTYPE(rest,*args)(get(n.encode()))
create=gl('glCreateShader',U,[U]);source=gl('glShaderSource',None,[U,I,c.POINTER(c.c_char_p),P]);compile=gl('glCompileShader',None,[U]);iv=gl('glGetShaderiv',None,[U,U,c.POINTER(I)]);log=gl('glGetShaderInfoLog',None,[U,I,P,P])
s=open('dist/engine3d.js').read();v=re.search("const vertex='(.*?)';",s).group(1);f=json.loads(re.search(r'const fragment=(".*?");\n',s).group(1));shaders=[]
for kind,txt in [(0x8B31,v),(0x8B30,f)]:
 sh=create(kind);src=c.c_char_p(txt.encode());source(sh,1,c.byref(src),None);compile(sh);ok=I();iv(sh,0x8B81,c.byref(ok));buf=c.create_string_buffer(16000);log(sh,len(buf),None,buf);assert ok.value,buf.value.decode();shaders.append(sh)
p=gl('glCreateProgram',U,[])();attach=gl('glAttachShader',None,[U,U])
for sh in shaders:attach(p,sh)
gl('glLinkProgram',None,[U])(p);ok=I();gl('glGetProgramiv',None,[U,U,c.POINTER(I)])(p,0x8B82,c.byref(ok));buf=c.create_string_buffer(16000);gl('glGetProgramInfoLog',None,[U,I,P,P])(p,len(buf),None,buf);assert ok.value,buf.value.decode()
print('PASS: renderer vertex + fragment shaders compiled and linked on EGL GLES2')
