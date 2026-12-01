exec(open('tests/shader77.py').read())
for name in ['skyFrag','postFrag','bloomFrag']:
 txt=re.search(r"const "+name+r"='(.*?)';",s).group(1).replace('\\n','\n')
 vert=re.search(r"const skyVertex='(.*?)';",s).group(1)
 pair=[]
 for kind,code in [(0x8B31,vert),(0x8B30,txt)]:
  sh=create(kind);src=c.c_char_p(code.encode());source(sh,1,c.byref(src),None);compile(sh);ok=I();iv(sh,0x8B81,c.byref(ok));buf=c.create_string_buffer(16000);log(sh,len(buf),None,buf);assert ok.value,(name,buf.value.decode());pair.append(sh)
 p=gl('glCreateProgram',U,[])()
 for sh in pair:attach(p,sh)
 gl('glLinkProgram',None,[U])(p);ok=I();gl('glGetProgramiv',None,[U,U,c.POINTER(I)])(p,0x8B82,c.byref(ok));assert ok.value,name
 print('PASS GLES2 compile/link:',name)
