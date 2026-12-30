export LANG=C.UTF-8 TZ=KST-9 TERM=xterm-256color PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin EDITOR=vi PAGER=less HISTCONTROL=
if [ -n "$BASH_VERSION" ]; then
  bind 'set enable-bracketed-paste off' 2>/dev/null; shopt -s checkwinsize
  alias ls='ls --color=auto' ll='ls -l --color=auto' grep='grep --color=auto'
  # 화면에는 안 보이는 표시로, 어떤 명령이 어떤 결과를 냈는지 웹 화면에 알려 준다
  PS0='\e]777;C;$(HISTTIMEFORMAT= history 1 | sed "s/^ *[0-9]* *//" | base64 -w0)\a'
  PROMPT_COMMAND='printf "\e]777;D;%s\a" "$?"'
  if [ "$(id -u)" = 0 ]; then PS1='root@\h:\w# '; else PS1='\u@\h:\w$ '; fi
fi
