import { Component, type ReactNode } from "react";
import { AlertTriangle } from "lucide-react";
import { GlassSurface } from "@/components/Glass";
export class ErrorBoundary extends Component<{children:ReactNode;label?:string},{error:Error|null}>{
  state={error:null as Error|null};
  static getDerivedStateFromError(error:Error){return{error}}
  componentDidCatch(error:Error){console.error("[aether]",this.props.label,error)}
  render(){if(this.state.error)return <GlassSurface className="p-6 flex flex-col items-center gap-3 text-center" material="smoked">
    <AlertTriangle size={22} className="text-danger"/><div className="text-soft font-medium">{this.props.label??"Something"} went wrong</div>
    <div className="text-xs text-titanium max-w-sm">{this.state.error.message}</div>
    <button className="ae-btn ae-btn-sm" onClick={()=>this.setState({error:null})}>Retry</button></GlassSurface>;
    return this.props.children}}