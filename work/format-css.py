from pathlib import Path

def format_css(path):
    source=path.read_text()
    output=[]
    buffer=[]
    indent=0
    quote=None
    escaped=False
    parens=0
    comment=False
    i=0
    def flush():
        line=''.join(buffer).strip()
        if line:
            output.append('  '*indent+line)
        buffer.clear()
    while i<len(source):
        c=source[i]
        if comment:
            buffer.append(c)
            if c=='*' and i+1<len(source) and source[i+1]=='/':
                buffer.append('/');i+=1;comment=False;flush()
        elif quote:
            buffer.append(c)
            if escaped: escaped=False
            elif c=='\\': escaped=True
            elif c==quote: quote=None
        elif c=='/' and i+1<len(source) and source[i+1]=='*':
            flush();buffer.extend(['/', '*']);i+=1;comment=True
        elif c in ['"', "'"]:
            quote=c;buffer.append(c)
        elif c=='(':
            parens+=1;buffer.append(c)
        elif c==')':
            parens-=1;buffer.append(c)
        elif c=='{' and parens==0:
            buffer.append(' {');flush();indent+=1
        elif c=='}' and parens==0:
            flush();indent=max(0,indent-1);output.append('  '*indent+'}');output.append('')
        elif c==';' and parens==0:
            buffer.append(c);flush()
        elif c.isspace():
            if buffer and buffer[-1]!=' ':buffer.append(' ')
        else:buffer.append(c)
        i+=1
    flush()
    path.write_text('\n'.join(output).strip()+'\n')

for name in ['src/style.css','public/service/styles.css']:
    format_css(Path(name))
